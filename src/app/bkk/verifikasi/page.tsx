"use client";

/**
 * /bkk/verifikasi — Antrian verifikasi akun perusahaan (FIFO).
 *
 * Heading outline (design-rules §3):
 *   h1: "Antrian Verifikasi Akun"
 *     h2: nama perusahaan tiap baris (di modal detail — Fase 3)
 *
 * Fase 2: tabel list antrian, klik baris buka modal detail + aksi.
 * Design-rules yang diterapkan:
 * - text-sm minimum untuk semua label tabel (§2)
 * - max-w-[65ch] pada teks deskriptif (§4)
 * - Kontras ink-700 (§7)
 */

import { useCallback, useEffect, useState } from "react";
import BKKLayout from "@/components/bkk/BKKLayout";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, CARD, DataList, INPUT, LABEL, LINK, Loading, Modal, Notice,
  PageHeader, Quote, TABLE, TD, TH,
} from "@/components/dashboard/kit";

type AntrianItem = {
  userId:         string;
  namaKontak:     string;
  email:          string;
  namaPerusahaan: string;
  bidang:         string | null;
  dokumenUrl:     string | null;
  catatanSebelumnya: string | null;
  terdaftarPada:  string;
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric", month: "long", year: "numeric",
  });
}

function daysAgo(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days === 0) return "Hari ini";
  if (days === 1) return "1 hari lalu";
  return `${days} hari lalu`;
}

// ── Modal detail + aksi ────────────────────────────────────────────────────

function DetailModal({
  item,
  onClose,
  onAction,
}: {
  item:     AntrianItem;
  onClose:  () => void;
  onAction: (userId: string, action: "setujui" | "tolak", catatan?: string) => Promise<void>;
}) {
  const [catatan, setCatatan] = useState("");
  const [showTolak, setShowTolak] = useState(false);
  const [loading, setLoading]    = useState(false);
  const [error, setError]        = useState("");

  const handleAction = async (action: "setujui" | "tolak") => {
    if (action === "tolak" && catatan.trim().length < 10) {
      setError("Catatan penolakan minimal 10 karakter.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await onAction(item.userId, action, catatan);
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal memproses.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={item.namaPerusahaan}
      onClose={onClose}
      footer={
        showTolak ? (
          <>
            <button
              type="button"
              onClick={() => { setShowTolak(false); setCatatan(""); setError(""); }}
              className={BTN_SECONDARY}
            >
              Batal
            </button>
            <button
              type="button"
              disabled={loading || catatan.trim().length < 10}
              onClick={() => handleAction("tolak")}
              className={BTN_DANGER}
            >
              {loading ? "Memproses…" : "Konfirmasi Tolak"}
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={onClose} className={`${BTN_SECONDARY} mr-auto`}>Tutup</button>
            <button type="button" onClick={() => setShowTolak(true)} className={BTN_DANGER}>Tolak</button>
            <button type="button" disabled={loading} onClick={() => handleAction("setujui")} className={BTN_PRIMARY}>
              {loading ? "Memproses…" : "Setujui"}
            </button>
          </>
        )
      }
    >
      <DataList
        items={[
          ["Nama kontak", item.namaKontak],
          ["Email", item.email],
          ["Bidang usaha", item.bidang],
          ["Tanggal daftar", formatDate(item.terdaftarPada)],
          ["Dokumen legalitas", item.dokumenUrl ? (
            <a href={item.dokumenUrl} target="_blank" rel="noopener noreferrer" className={LINK}>Lihat dokumen</a>
          ) : "Tidak ada dokumen diunggah"],
        ]}
      />

      {item.catatanSebelumnya && (
        <Quote label="Pengajuan ulang. Alasan penolakan sebelumnya">{item.catatanSebelumnya}</Quote>
      )}

      {error && <Notice tone="error">{error}</Notice>}

      {showTolak && (
        <div>
          <label htmlFor="catatan-penolakan" className={LABEL}>Catatan penolakan (wajib)</label>
          <textarea
            id="catatan-penolakan"
            autoFocus
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            rows={3}
            className={INPUT}
          />
          <p className="mt-1 text-xs text-ink-600">{catatan.trim().length} dari minimal 10 karakter</p>
        </div>
      )}
    </Modal>
  );
}

// ── Halaman ───────────────────────────────────────────────────────────────

export default function VerifikasiPage() {
  const [items, setItems]       = useState<AntrianItem[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");
  const [selected, setSelected] = useState<AntrianItem | null>(null);

  const fetchAntrian = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res  = await fetch("/api/bkk/verifikasi");
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Gagal memuat."); return; }
      setItems(data.items);
    } catch { setError("Kesalahan koneksi."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAntrian(); }, [fetchAntrian]);

  const handleAction = async (userId: string, action: "setujui" | "tolak", catatan?: string) => {
    const res  = await fetch("/api/bkk/verifikasi", {
      method:  "PATCH",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ userId, action, catatan }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Gagal memproses.");
    // Hapus baris dari list setelah aksi
    setItems((prev) => prev.filter((i) => i.userId !== userId));
  };

  return (
    <BKKLayout>
      <PageHeader
        title="Verifikasi Akun"
        description="Pengajuan akun mitra, yang paling lama menunggu berada paling atas."
      />

      {error && <Notice tone="error">{error}</Notice>}

      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <div className={CARD}>
          <EmptyState
            title="Tidak ada pengajuan menunggu"
            description="Semua pengajuan pendaftaran mitra baru sudah selesai diproses."
          />
        </div>
      ) : (
        <div className={`${CARD} overflow-x-auto`}>
          <table className={TABLE}>
            <thead>
              <tr>
                <th className={TH}>Perusahaan</th>
                <th className={`${TH} hidden sm:table-cell`}>Bidang</th>
                <th className={`${TH} hidden md:table-cell`}>Menunggu sejak</th>
                <th className={TH} aria-label="Aksi"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-150">
              {items.map((item) => (
                <tr key={item.userId}>
                  <td className={TD}>
                    <p className="font-medium text-ink">{item.namaPerusahaan}</p>
                    <p className="[overflow-wrap:anywhere] text-ink-600">{item.email}</p>
                  </td>
                  <td className={`${TD} hidden sm:table-cell`}>{item.bidang ?? "—"}</td>
                  <td className={`${TD} hidden md:table-cell`}>{daysAgo(item.terdaftarPada)}</td>
                  <td className={`${TD} text-right`}>
                    <button type="button" onClick={() => setSelected(item)} className={LINK}>Tinjau</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal detail */}
      {selected && (
        <DetailModal
          item={selected}
          onClose={() => setSelected(null)}
          onAction={handleAction}
        />
      )}
    </BKKLayout>
  );
}
