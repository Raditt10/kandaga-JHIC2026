"use client";

/**
 * /bkk/kontak — Antrian permintaan kontak (minat perusahaan ke karya siswa).
 *
 * Sisi BKK dari alurMitra.md §2. Perusahaan tidak pernah menghubungi siswa
 * langsung; BKK meninjau tiap permintaan lalu memutuskan.
 *
 * Heading outline (design-rules §3):
 *   h1: "Antrian Permintaan Kontak"
 *     h2: judul modal detail (nama perusahaan / judul karya)
 *
 * Design-rules yang diterapkan:
 * - text-sm minimum untuk semua label tabel (§2)
 * - max-w-[65ch] pada teks deskriptif (§4)
 * - Kontras ink-700 (§7)
 */

import { useCallback, useEffect, useState } from "react";
import BKKLayout from "@/components/bkk/BKKLayout";
import { TUJUAN_MINAT as TUJUAN_LABEL } from "@/lib/status-minat";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, CARD, DataList, INPUT, LABEL, LINK, Loading, Modal, Notice,
  PageHeader, Quote, Status, Surel, TABLE, Tabs, TD, TH,
} from "@/components/dashboard/kit";

// ── Tipe ───────────────────────────────────────────────────────────────────

type StatusKey = "terkirim" | "ditinjau" | "klarifikasi" | "diteruskan" | "ditolak";
type ActionKey = "tinjau" | "klarifikasi" | "teruskan" | "tolak";

type AntrianItem = {
  id:         string;
  status:     StatusKey;
  tujuan:     string;
  pesan:      string;
  catatanBkk: string | null;
  balasan:    string | null;
  createdAt:  string;
  updatedAt:  string;
  reviewedAt: string | null;
  perusahaan: {
    nama:   string;
    bidang: string | null;
    kontak: string;
    email:  string;
  };
  karya: {
    id:           string;
    title:        string;
    thumbnailUrl: string | null;
    jurusanNama:  string;
    siswaNama:    string;
    year:         number;
    diminatiIndustri: boolean;
  };
};

// ── Pemetaan status & tujuan (samakan dengan company/riwayat) ──────────────

const STATUS_MAP = {
  terkirim:    { label: "Menunggu ditinjau",    tone: "info" },
  ditinjau:    { label: "Sedang ditinjau",      tone: "tunggu" },
  klarifikasi: { label: "Menunggu klarifikasi", tone: "tunggu" },
  diteruskan:  { label: "Diteruskan ke siswa",  tone: "ok" },
  ditolak:     { label: "Tidak dapat diproses", tone: "tolak" },
} as const;

/** Permintaan final tidak bisa diproses ulang. */
const isFinal = (s: StatusKey) => s === "diteruskan" || s === "ditolak";

const MIN_CATATAN = 10;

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
  onBadge,
}: {
  item:     AntrianItem;
  onClose:  () => void;
  onAction: (id: string, action: ActionKey, catatan?: string) => Promise<void>;
  onBadge:  (projectId: string, beri: boolean) => Promise<void>;
}) {
  const [noteMode, setNoteMode] = useState<null | "klarifikasi" | "tolak">(null);
  const [catatan, setCatatan]   = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  const statusInfo = STATUS_MAP[item.status];
  const final      = isFinal(item.status);

  const run = async (action: ActionKey, note?: string) => {
    setError("");
    setLoading(true);
    try {
      await onAction(item.id, action, note);
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal memproses.");
    } finally {
      setLoading(false);
    }
  };

  const ubahBadge = async () => {
    setError("");
    setLoading(true);
    try {
      await onBadge(item.karya.id, !item.karya.diminatiIndustri);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal memproses badge.");
    } finally {
      setLoading(false);
    }
  };

  const submitNote = () => {
    if (catatan.trim().length < MIN_CATATAN) {
      setError(`Catatan minimal ${MIN_CATATAN} karakter.`);
      return;
    }
    if (noteMode) run(noteMode, catatan);
  };

  return (
    <Modal
      title={item.perusahaan.nama}
      onClose={onClose}
      footer={
        noteMode ? (
          <>
            <button
              type="button"
              onClick={() => { setNoteMode(null); setCatatan(""); setError(""); }}
              className={BTN_SECONDARY}
            >
              Batal
            </button>
            <button
              type="button"
              disabled={loading || catatan.trim().length < MIN_CATATAN}
              onClick={submitNote}
              className={noteMode === "tolak" ? BTN_DANGER : BTN_PRIMARY}
            >
              {loading ? "Memproses…" : noteMode === "tolak" ? "Konfirmasi Tolak" : "Kirim Klarifikasi"}
            </button>
          </>
        ) : final ? (
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>Tutup</button>
        ) : (
          <>
            <button type="button" onClick={onClose} className={`${BTN_SECONDARY} sm:mr-auto`}>Tutup</button>
            <button type="button" disabled={loading} onClick={() => setNoteMode("tolak")} className={BTN_DANGER}>
              Tolak
            </button>
            <button type="button" disabled={loading} onClick={() => setNoteMode("klarifikasi")} className={BTN_SECONDARY}>
              Minta Klarifikasi
            </button>
            {item.status === "terkirim" && (
              <button type="button" disabled={loading} onClick={() => run("tinjau")} className={BTN_SECONDARY}>
                Tandai Ditinjau
              </button>
            )}
            <button type="button" disabled={loading} onClick={() => run("teruskan")} className={BTN_PRIMARY}>
              {loading ? "Memproses…" : "Teruskan ke Siswa"}
            </button>
          </>
        )
      }
    >
      <Status tone={statusInfo.tone}>{statusInfo.label}</Status>

      <DataList
        items={[
          ["Karya yang diminta", item.karya.title],
          ["Siswa", `${item.karya.siswaNama}, ${item.karya.jurusanNama} (${item.karya.year})`],
          ["Nama kontak", item.perusahaan.kontak],
          ["Email", item.perusahaan.email],
          ["Bidang usaha", item.perusahaan.bidang],
          ["Tujuan", TUJUAN_LABEL[item.tujuan] ?? item.tujuan],
          ["Tanggal masuk", `${formatDate(item.createdAt)} (${daysAgo(item.createdAt).toLowerCase()})`],
        ]}
      />

      <Quote label="Pesan dari perusahaan">{item.pesan}</Quote>
      {item.catatanBkk && <Quote label="Catatan BKK">{item.catatanBkk}</Quote>}
      {item.balasan && <Quote label="Balasan perusahaan">{item.balasan}</Quote>}

      {item.status === "diteruskan" && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-150 pt-5">
          <div>
            <p className="text-sm font-medium text-ink">Badge Diminati Industri</p>
            <p className="text-sm text-ink-600">
              {item.karya.diminatiIndustri
                ? "Badge ini sedang tampil di galeri."
                : "Tandai karya ini di galeri dan beri tahu siswanya."}
            </p>
          </div>
          <button type="button" disabled={loading} onClick={ubahBadge} className={BTN_SECONDARY}>
            {item.karya.diminatiIndustri ? "Cabut Badge" : "Beri Badge"}
          </button>
        </div>
      )}

      {error && <Notice tone="error">{error}</Notice>}

      {noteMode && (
        <div>
          <label htmlFor="catatan-kontak" className={LABEL}>
            {noteMode === "tolak" ? "Alasan penolakan (wajib)" : "Hal yang perlu diklarifikasi (wajib)"}
          </label>
          <textarea
            id="catatan-kontak"
            autoFocus
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            rows={3}
            className={INPUT}
          />
          <p className="mt-1 text-xs text-ink-600">{catatan.trim().length} dari minimal {MIN_CATATAN} karakter</p>
        </div>
      )}

      {final && !noteMode && (
        <p className="text-sm text-ink-600">
          Permintaan ini sudah diputuskan
          {item.reviewedAt ? ` pada ${formatDate(item.reviewedAt)}` : ""}. Status tidak bisa diubah lagi.
        </p>
      )}
    </Modal>
  );
}

// ── Halaman ───────────────────────────────────────────────────────────────

type Filter = "aktif" | "semua";

export default function BKKKontakPage() {
  const [items, setItems]       = useState<AntrianItem[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");
  const [filter, setFilter]     = useState<Filter>("aktif");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = items.find((i) => i.id === selectedId);

  const fetchAntrian = useCallback(async (f: Filter) => {
    setLoading(true);
    setError("");
    try {
      const res  = await fetch(`/api/bkk/kontak?status=${f === "semua" ? "semua" : "aktif"}`);
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Gagal memuat antrian."); return; }
      setItems(data.items);
    } catch {
      setError("Kesalahan koneksi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAntrian(filter); }, [fetchAntrian, filter]);

  const handleAction = async (id: string, action: ActionKey, catatan?: string) => {
    const res  = await fetch("/api/bkk/kontak", {
      method:  "PATCH",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ id, action, catatan }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Gagal memproses.");

    // Di antrian aktif, baris yang sudah final hilang dari daftar.
    // Di mode "semua", cukup perbarui barisnya di tempat.
    if (filter === "aktif" && isFinal(data.status as StatusKey)) {
      setItems((prev) => prev.filter((i) => i.id !== id));
    } else {
      setItems((prev) =>
        prev.map((i) =>
          i.id === id
            ? {
                ...i,
                status:     data.status as StatusKey,
                // Samakan dengan API: "tinjau" mempertahankan catatan, klarifikasi baru menghapus balasan lama.
                catatanBkk: action === "tinjau" ? i.catatanBkk : catatan?.trim() || null,
                balasan:    action === "klarifikasi" ? null : i.balasan,
                reviewedAt: new Date().toISOString(),
              }
            : i
        )
      );
    }
  };

  const handleBadge = async (projectId: string, beri: boolean) => {
    const res  = await fetch("/api/bkk/badge", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ projectId, beri }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Gagal memproses badge.");
    // Satu karya bisa diminati beberapa perusahaan, jadi semua barisnya diperbarui.
    setItems((prev) =>
      prev.map((i) =>
        i.karya.id === projectId ? { ...i, karya: { ...i.karya, diminatiIndustri: beri } } : i
      )
    );
  };

  return (
    <BKKLayout>
      <PageHeader
        title="Antrian Kontak"
        description="Perusahaan tidak menghubungi siswa secara langsung. Tinjau permintaannya, lalu teruskan, minta klarifikasi, atau tolak dengan catatan."
      />

      {error && <Notice tone="error">{error}</Notice>}

      <div className="space-y-5">
        <Tabs
          label="Filter permintaan"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "aktif", label: "Perlu tindakan" },
            { value: "semua", label: "Semua" },
          ]}
        />

        {loading ? (
          <Loading />
        ) : items.length === 0 ? (
          <div className={CARD}>
            <EmptyState
              title={filter === "aktif" ? "Tidak ada permintaan aktif" : "Belum ada permintaan kontak"}
              description={
                filter === "aktif"
                  ? "Semua permintaan sudah diputuskan. Riwayatnya ada di tab Semua."
                  : "Permintaan akan muncul di sini setelah perusahaan mengajukan minat pada sebuah karya."
              }
            />
          </div>
        ) : (
          <div className={`${CARD} overflow-x-auto`}>
            <table className={TABLE}>
              <thead>
                <tr>
                  <th className={TH}>Perusahaan</th>
                  <th className={`${TH} hidden sm:table-cell`}>Karya dan siswa</th>
                  <th className={`${TH} hidden lg:table-cell`}>Tujuan</th>
                  <th className={`${TH} hidden sm:table-cell`}>Status</th>
                  <th className={`${TH} hidden md:table-cell`}>Masuk</th>
                  <th className={TH} aria-label="Aksi"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-150">
                {items.map((item) => {
                  const s = STATUS_MAP[item.status];
                  const status = (
                    <>
                      <Status tone={s.tone}>{s.label}</Status>
                      {item.balasan && !isFinal(item.status) && (
                        <p className="text-ink-600">Klarifikasi sudah dibalas</p>
                      )}
                    </>
                  );
                  return (
                    <tr key={item.id}>
                      <td className={TD}>
                        <p className="font-medium text-ink">{item.perusahaan.nama}</p>
                        <Surel>{item.perusahaan.email}</Surel>
                        <p className="mt-1 sm:hidden">{item.karya.title}, {item.karya.siswaNama}</p>
                        <div className="mt-1 sm:hidden">{status}</div>
                      </td>
                      <td className={`${TD} hidden sm:table-cell`}>
                        <p>{item.karya.title}</p>
                        <p className="text-ink-600">{item.karya.siswaNama}</p>
                      </td>
                      <td className={`${TD} hidden lg:table-cell`}>{TUJUAN_LABEL[item.tujuan] ?? item.tujuan}</td>
                      <td className={`${TD} hidden sm:table-cell`}>{status}</td>
                      <td className={`${TD} hidden whitespace-nowrap md:table-cell`}>{daysAgo(item.createdAt)}</td>
                      <td className={`${TD} text-right`}>
                        <button type="button" onClick={() => setSelectedId(item.id)} className={LINK}>
                          {isFinal(item.status) ? "Lihat" : "Tinjau"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <DetailModal
          item={selected}
          onClose={() => setSelectedId(null)}
          onAction={handleAction}
          onBadge={handleBadge}
        />
      )}

    </BKKLayout>
  );
}
