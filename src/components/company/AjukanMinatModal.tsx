"use client";

/**
 * AjukanMinatModal — modal form ajukan minat rekrutmen/magang via BKK.
 * Dipakai di /company/katalog dan /company/tersimpan.
 *
 * Heading outline:
 *   h2: "Ajukan Minat via BKK" (modal, bukan h1 halaman)
 *
 * Aturan bisnis (AGENTS.md §5):
 * - Perusahaan tidak pernah kontak siswa langsung
 * - Semua permintaan masuk ke antrian BKK terlebih dahulu
 */

import { useState } from "react";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT, LABEL, Modal, Notice } from "@/components/dashboard/kit";

export type MinatProject = {
  id:          string;
  title:       string;
  siswaNama:   string;
  jurusanNama: string;
  year:        number;
};

type Tujuan = "magang" | "kerja" | "kolaborasi";

const TUJUAN_OPTIONS: { value: Tujuan; label: string; desc: string }[] = [
  {
    value: "magang",
    label: "Magang / PKL",
    desc:  "Program Praktik Kerja Lapangan 6–10 bulan",
  },
  {
    value: "kerja",
    label: "Rekrutmen Kerja",
    desc:  "Penawaran posisi kerja penuh waktu atau paruh waktu",
  },
  {
    value: "kolaborasi",
    label: "Kolaborasi Proyek",
    desc:  "Kerja sama riset, tugas akhir, atau proyek teknis",
  },
];

interface Props {
  project:  MinatProject;
  onClose:  () => void;
}

export default function AjukanMinatModal({ project, onClose }: Props) {
  const [tujuan, setTujuan]   = useState<Tujuan | "">("");
  const [pesan, setPesan]     = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const [success, setSuccess] = useState(false);

  const MIN_PESAN = 20;
  const pesanOk   = pesan.trim().length >= MIN_PESAN;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tujuan) { setError("Pilih tujuan pengajuan."); return; }
    if (!pesanOk) { setError(`Pesan minimal ${MIN_PESAN} karakter.`); return; }

    setError("");
    setLoading(true);

    try {
      const res  = await fetch("/api/company/minat", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ projectId: project.id, tujuan, pesan }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Gagal mengirim. Coba lagi.");
        return;
      }

      setSuccess(true);
    } catch {
      setError("Kesalahan koneksi. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={success ? "Minat terkirim" : "Ajukan minat"}
      onClose={onClose}
      footer={
        success ? (
          <button type="button" onClick={onClose} className={BTN_PRIMARY}>Tutup</button>
        ) : (
          <>
            <button type="button" onClick={onClose} className={BTN_SECONDARY}>Batal</button>
            <button
              type="submit"
              form="form-minat"
              disabled={loading || !tujuan || !pesanOk}
              className={BTN_PRIMARY}
            >
              {loading ? "Mengirim…" : "Kirim ke BKK"}
            </button>
          </>
        )
      }
    >
      <div>
        <p className="text-sm font-medium text-ink">{project.title}</p>
        <p className="text-sm text-ink-600">{project.siswaNama}, {project.jurusanNama} ({project.year})</p>
      </div>

      {success ? (
        <p role="status" className="text-sm text-ink-700">
          BKK akan meninjau permintaan Anda. Statusnya bisa dipantau di halaman Riwayat Permintaan.
        </p>
      ) : (
        <form id="form-minat" onSubmit={handleSubmit} className="space-y-5">
          {error && <Notice tone="error">{error}</Notice>}

          <fieldset>
            <legend className={LABEL}>Tujuan pengajuan</legend>
            <div className="divide-y divide-ink-150 rounded-lg border border-ink-150">
              {TUJUAN_OPTIONS.map((opt) => (
                <label key={opt.value} className="flex cursor-pointer items-start gap-3 px-4 py-3">
                  <input
                    type="radio"
                    name="tujuan"
                    value={opt.value}
                    checked={tujuan === opt.value}
                    onChange={() => setTujuan(opt.value)}
                    className="mt-1 accent-primary"
                  />
                  <span>
                    <span className="block text-sm font-medium text-ink">{opt.label}</span>
                    <span className="block text-sm text-ink-600">{opt.desc}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="pesan-minat" className={LABEL}>Pesan untuk BKK</label>
            <textarea
              id="pesan-minat"
              value={pesan}
              onChange={(e) => setPesan(e.target.value)}
              rows={4}
              placeholder="Kebutuhan perusahaan, posisi yang ditawarkan, dan alasan tertarik pada karya ini"
              className={INPUT}
            />
            <p className="mt-1 text-xs text-ink-600">{pesan.trim().length} dari minimal {MIN_PESAN} karakter</p>
          </div>

          <p className="text-sm text-ink-600">
            Permintaan ditinjau BKK sebelum diteruskan. Siswa tidak dihubungi secara langsung.
          </p>
        </form>
      )}
    </Modal>
  );
}
