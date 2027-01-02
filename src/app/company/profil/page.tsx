"use client";

/**
 * /company/profil — Edit profil perusahaan.
 *
 * Sesuai alurMitra.md §2 & §8:
 * - Nama perusahaan, bidang usaha, dokumen URL → bisa diedit
 * - Status verifikasi → READ-ONLY (tidak bisa diubah dari sini)
 *
 * Heading outline:
 *   h1: "Profil Perusahaan"
 *     h2: "Informasi Akun" (read-only)
 *     h2: "Data Perusahaan" (form edit)
 */

import { useCallback, useEffect, useState } from "react";
import CompanyLayout from "@/components/company/CompanyLayout";
import { useSession } from "next-auth/react";
import { ACCEPT_DOKUMEN } from "@/lib/upload-types";
import {
  BTN_PRIMARY, BTN_SECONDARY, CARD, DataList, H2, INPUT, LABEL, LINK, Loading, Notice, PageHeader, Quote, Status,
} from "@/components/dashboard/kit";
import { pilihanBidang } from "@/lib/bidang-usaha";

type ProfilData = {
  namaKontak:         string;
  email:              string;
  terdaftarPada:      string;
  namaPerusahaan:     string;
  bidang:             string | null;
  dokumenUrl:         string | null;
  verificationStatus: string;
  catatanVerifikasi:  string | null;
};

const STATUS_MAP = {
  pending:   { label: "Menunggu verifikasi", tone: "tunggu" },
  disetujui: { label: "Disetujui",           tone: "ok" },
  ditolak:   { label: "Tidak disetujui",     tone: "tolak" },
} as const;

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric", month: "long", year: "numeric",
  });
}

export default function ProfilPage() {
  const { data: session } = useSession();
  const [profil, setProfil]   = useState<ProfilData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState("");
  const [success, setSuccess] = useState("");

  // Form state
  const [namaPerusahaan, setNamaPerusahaan] = useState("");
  const [bidang, setBidang]                 = useState("");
  const [dokumen, setDokumen]               = useState<File | null>(null);
  const [inputKey, setInputKey]             = useState(0); // ganti key = kosongkan input berkas
  const [isDirty, setIsDirty]               = useState(false);

  const fetchProfil = useCallback(async () => {
    setLoading(true);
    try {
      const res  = await fetch("/api/company/profil");
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Gagal memuat."); return; }
      setProfil(data);
      // Isi form dengan nilai awal dari DB
      setNamaPerusahaan(data.namaPerusahaan ?? "");
      setBidang(data.bidang ?? "");
    } catch { setError("Kesalahan koneksi."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchProfil(); }, [fetchProfil]);

  // Deteksi perubahan
  useEffect(() => {
    if (!profil) return;
    const dirty =
      namaPerusahaan !== (profil.namaPerusahaan ?? "") ||
      bidang         !== (profil.bidang ?? "") ||
      dokumen        !== null;
    setIsDirty(dirty);
  }, [namaPerusahaan, bidang, dokumen, profil]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaPerusahaan.trim()) { setError("Nama perusahaan tidak boleh kosong."); return; }
    setError(""); setSuccess(""); setSaving(true);
    try {
      const body = new FormData();
      body.set("namaPerusahaan", namaPerusahaan);
      body.set("bidang", bidang);
      if (dokumen) body.set("dokumen", dokumen);
      const res  = await fetch("/api/company/profil", { method: "PATCH", body });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Gagal menyimpan."); return; }
      setSuccess("Profil berhasil diperbarui.");
      setProfil((p) => p ? { ...p, namaPerusahaan, bidang: bidang || null, dokumenUrl: data.dokumenUrl } : p);
      setDokumen(null);
      setInputKey((k) => k + 1);
      setIsDirty(false);
    } catch { setError("Kesalahan koneksi."); }
    finally { setSaving(false); }
  };

  const status = STATUS_MAP[profil?.verificationStatus as keyof typeof STATUS_MAP] ?? STATUS_MAP.pending;

  return (
    <CompanyLayout>
      <PageHeader title="Profil Perusahaan" description="Data perusahaan dan dokumen legalitas yang dilihat BKK." />

      {loading ? (
        <Loading />
      ) : (
        <div className={`${CARD} divide-y divide-ink-150`}>
          <section className="grid gap-x-10 gap-y-4 p-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div>
              <h2 className={H2}>Akun</h2>
              <p className="mt-1 text-sm text-ink-600">Bagian ini tidak dapat diubah dari halaman ini.</p>
            </div>
            <div className="space-y-4">
              <DataList
                items={[
                  ["Nama narahubung", session?.user?.name ?? profil?.namaKontak],
                  ["Email", session?.user?.email ?? profil?.email],
                  ["Terdaftar sejak", profil?.terdaftarPada && formatDate(profil.terdaftarPada)],
                  ["Status verifikasi", <Status key="status" tone={status.tone}>{status.label}</Status>],
                ]}
              />
              {profil?.verificationStatus === "ditolak" && profil.catatanVerifikasi && (
                <Quote label="Catatan dari BKK">{profil.catatanVerifikasi}</Quote>
              )}
            </div>
          </section>

          <form onSubmit={handleSave} className="grid gap-x-10 gap-y-4 p-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div>
              <h2 className={H2}>Data perusahaan</h2>
              <p className="mt-1 text-sm text-ink-600">BKK diberi tahu setiap kali dokumen legalitas diganti.</p>
            </div>
            <div className="space-y-5">
              {success && <Notice tone="ok">{success}</Notice>}
              {error && <Notice tone="error">{error}</Notice>}

              <div>
                <label htmlFor="nama-perusahaan" className={LABEL}>Nama perusahaan</label>
                <input
                  id="nama-perusahaan"
                  type="text"
                  value={namaPerusahaan}
                  onChange={(e) => setNamaPerusahaan(e.target.value)}
                  className={INPUT}
                  required
                />
              </div>

              <div>
                <label htmlFor="bidang-usaha" className={LABEL}>Bidang usaha</label>
                <select id="bidang-usaha" value={bidang} onChange={(e) => setBidang(e.target.value)} className={INPUT}>
                  <option value="">Belum dipilih</option>
                  {pilihanBidang(profil?.bidang).map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="dokumen-legalitas" className={LABEL}>Dokumen legalitas</label>
                <input
                  key={inputKey}
                  id="dokumen-legalitas"
                  type="file"
                  accept={ACCEPT_DOKUMEN}
                  onChange={(e) => setDokumen(e.target.files?.[0] ?? null)}
                  className={`${INPUT} file:mr-3 file:rounded-md file:border-0 file:bg-ink-100 file:px-3 file:py-1 file:text-sm file:font-medium file:text-ink-700`}
                />
                <p className="mt-1.5 text-sm text-ink-600">
                  NIB, NPWP, atau SK dalam PDF, JPG, atau PNG, maksimal 5 MB.{" "}
                  {profil?.dokumenUrl && (
                    <a href={profil.dokumenUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
                      Lihat dokumen saat ini
                    </a>
                  )}
                </p>
              </div>

              <div className="flex gap-2">
                <button type="submit" disabled={saving || !isDirty} className={BTN_PRIMARY}>
                  {saving ? "Menyimpan…" : "Simpan Perubahan"}
                </button>
                {isDirty && (
                  <button
                    type="button"
                    onClick={() => {
                      setNamaPerusahaan(profil?.namaPerusahaan ?? "");
                      setBidang(profil?.bidang ?? "");
                      setDokumen(null);
                      setInputKey((k) => k + 1);
                      setError(""); setSuccess("");
                    }}
                    className={BTN_SECONDARY}
                  >
                    Batal
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      )}
    </CompanyLayout>
  );
}
