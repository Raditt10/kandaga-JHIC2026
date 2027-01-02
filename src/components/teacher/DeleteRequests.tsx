"use client"

import { useState } from "react"
import { BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, CARD, H2, INPUT, LABEL, Notice } from "@/components/dashboard/kit"

type Permintaan = {
  id: string
  title: string
  studentName: string
  studentClass: string
  deleteRequestedAt: string | null
}

/** Permintaan siswa untuk menghapus karya yang sudah disetujui. */
export default function DeleteRequests({
  items,
  onLihat,
  onSelesai,
}: {
  items: Permintaan[]
  onLihat: (id: string) => void
  onSelesai: (pesan: string) => void
}) {
  const [aksi, setAksi] = useState<{ id: string; jenis: "hapus" | "tolak-hapus" } | null>(null)
  const [alasan, setAlasan] = useState("")
  const [mengirim, setMengirim] = useState(false)
  const [error, setError] = useState("")

  if (items.length === 0) return null

  const pilih = (id: string, jenis: "hapus" | "tolak-hapus") => {
    setAksi({ id, jenis })
    setAlasan("")
    setError("")
  }

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!aksi) return
    setMengirim(true)
    setError("")
    try {
      const res = await fetch(`/api/teacher/projects/${aksi.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: aksi.jenis, reviewNotes: alasan }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan keputusan.")
      setAksi(null)
      onSelesai(data.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan keputusan.")
    } finally {
      setMengirim(false)
    }
  }

  return (
    <section aria-labelledby="judul-permintaan-hapus" className="space-y-4">
      <div>
        <h2 id="judul-permintaan-hapus" className={H2}>Permintaan hapus karya ({items.length})</h2>
        <p className="mt-1 text-sm text-ink-600">Karya tetap tayang di galeri sampai Anda menyetujui.</p>
      </div>

      <ul className={`${CARD} divide-y divide-ink-150`}>
        {items.map((p) => (
          <li key={p.id} className="space-y-4 px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 text-sm">
                <p className="font-medium text-ink">{p.title}</p>
                <p className="text-ink-600">
                  {p.studentName}, {p.studentClass}
                  {p.deleteRequestedAt &&
                    `, diminta ${new Date(p.deleteRequestedAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}`}
                </p>
              </div>
              {aksi?.id !== p.id && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => onLihat(p.id)} className={BTN_SECONDARY}>Lihat Karya</button>
                  <button type="button" onClick={() => pilih(p.id, "tolak-hapus")} className={BTN_SECONDARY}>Tolak</button>
                  <button type="button" onClick={() => pilih(p.id, "hapus")} className={BTN_DANGER}>Setujui Hapus</button>
                </div>
              )}
            </div>

            {aksi?.id === p.id && (
              <form onSubmit={kirim} className="space-y-3">
                {aksi.jenis === "hapus" ? (
                  <p className="text-sm text-ink-700">
                    Karya ini akan hilang dari galeri dan daftar siswa. Lanjutkan?
                  </p>
                ) : (
                  <div>
                    <label htmlFor={`alasan-${p.id}`} className={LABEL}>
                      Alasan penolakan (minimal 10 karakter, dikirim ke siswa)
                    </label>
                    <textarea
                      id={`alasan-${p.id}`}
                      value={alasan}
                      onChange={(e) => setAlasan(e.target.value)}
                      required
                      minLength={10}
                      rows={2}
                      className={INPUT}
                    />
                  </div>
                )}
                {error && <Notice tone="error">{error}</Notice>}
                <div className="flex gap-2">
                  <button type="submit" disabled={mengirim} className={aksi.jenis === "hapus" ? BTN_DANGER : BTN_PRIMARY}>
                    {mengirim ? "Menyimpan…" : aksi.jenis === "hapus" ? "Ya, Hapus Karya" : "Kirim Penolakan"}
                  </button>
                  <button type="button" onClick={() => setAksi(null)} disabled={mengirim} className={BTN_SECONDARY}>
                    Batal
                  </button>
                </div>
              </form>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
