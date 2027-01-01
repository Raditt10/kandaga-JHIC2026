"use client"

import { useState } from "react"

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
    <section
      aria-labelledby="judul-permintaan-hapus"
      className="p-5 rounded-2xl bg-white border border-amber-200 shadow-xs space-y-3"
    >
      <div>
        <h2 id="judul-permintaan-hapus" className="font-heading text-sm font-bold text-ink">
          Permintaan Hapus Karya ({items.length})
        </h2>
        <p className="text-xs text-ink-600 mt-0.5">Karya tetap tayang di galeri sampai Anda menyetujui.</p>
      </div>

      <ul className="divide-y divide-ink-150">
        {items.map((p) => (
          <li key={p.id} className="py-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink">{p.title}</p>
                <p className="text-xs text-ink-600">
                  {p.studentName} ({p.studentClass})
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
                  <button
                    type="button"
                    onClick={() => onLihat(p.id)}
                    className="px-4 py-2 rounded-xl border border-ink-150 text-ink-700 hover:bg-ink-100 text-xs font-bold transition cursor-pointer"
                  >
                    Lihat Karya
                  </button>
                  <button
                    type="button"
                    onClick={() => pilih(p.id, "tolak-hapus")}
                    className="px-4 py-2 rounded-xl border border-ink-150 text-ink-700 hover:bg-ink-100 text-xs font-bold transition cursor-pointer"
                  >
                    Tolak
                  </button>
                  <button
                    type="button"
                    onClick={() => pilih(p.id, "hapus")}
                    className="px-4 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold transition cursor-pointer"
                  >
                    Setujui Hapus
                  </button>
                </div>
              )}
            </div>

            {aksi?.id === p.id && (
              <form onSubmit={kirim} className="space-y-2">
                {aksi.jenis === "hapus" ? (
                  <p className="text-sm text-ink-700">
                    Karya ini akan hilang dari galeri dan daftar siswa. Lanjutkan?
                  </p>
                ) : (
                  <>
                    <label htmlFor={`alasan-${p.id}`} className="block text-xs font-bold text-ink">
                      Alasan penolakan (min. 10 karakter, dikirim ke siswa)
                    </label>
                    <textarea
                      id={`alasan-${p.id}`}
                      value={alasan}
                      onChange={(e) => setAlasan(e.target.value)}
                      required
                      minLength={10}
                      rows={2}
                      className="w-full rounded-xl border border-ink-150 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </>
                )}
                {error && (
                  <p role="alert" className="text-xs text-rose-700">
                    {error}
                  </p>
                )}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={mengirim}
                    className={`px-4 py-2 rounded-xl text-white text-xs font-bold transition cursor-pointer disabled:opacity-60 ${
                      aksi.jenis === "hapus" ? "bg-rose-600 hover:bg-rose-700" : "bg-primary hover:bg-primary-dark"
                    }`}
                  >
                    {mengirim ? "Menyimpan..." : aksi.jenis === "hapus" ? "Ya, Hapus Karya" : "Kirim Penolakan"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAksi(null)}
                    disabled={mengirim}
                    className="px-4 py-2 rounded-xl border border-ink-150 text-ink-700 hover:bg-ink-100 text-xs font-bold transition cursor-pointer"
                  >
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
