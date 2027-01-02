"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { AUTH_BUTTON, AUTH_INPUT } from "@/components/auth/AuthCard"
import { pilihanBidang } from "@/lib/bidang-usaha"
import { ACCEPT_DOKUMEN } from "@/lib/upload-types"

/** Alasan penolakan BKK + formulir perbaikan untuk perusahaan yang ditolak. */
export default function AjukanUlangForm() {
  const router = useRouter()
  const { data: session, update } = useSession()
  const userId = session?.user?.id
  const [alasan, setAlasan] = useState<string | null>(null)
  const [nama, setNama] = useState("")
  const [bidang, setBidang] = useState("")
  const [bidangLama, setBidangLama] = useState<string | null>(null)
  const [dokumen, setDokumen] = useState<File | null>(null)
  const [dokumenLama, setDokumenLama] = useState<string | null>(null)
  const [siap, setSiap] = useState(false)
  const [mengirim, setMengirim] = useState(false)
  const [error, setError] = useState("")

  // Status di sesi bisa tertinggal dari database, jadi sesi disegarkan sebelum pindah halaman.
  const lanjut = async (status: string) => {
    await update()
    sessionStorage.removeItem("mitra_status_ditolak")
    if (status === "pending" && userId) sessionStorage.setItem("mitra_user_id", userId)
    router.replace(status === "disetujui" ? "/company" : "/mitra/menunggu")
  }

  useEffect(() => {
    if (!userId) return
    fetch("/api/company/profil", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)
        if (data.verificationStatus !== "ditolak") return lanjut(data.verificationStatus)
        setAlasan(data.catatanVerifikasi)
        setNama(data.namaPerusahaan)
        setBidang(data.bidang ?? "")
        setBidangLama(data.bidang)
        setDokumenLama(data.dokumenUrl)
        setSiap(true)
      })
      .catch(() => setError("Gagal memuat data pengajuan. Muat ulang halaman ini."))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setMengirim(true)
    try {
      const body = new FormData()
      body.set("ajukanUlang", "1")
      body.set("namaPerusahaan", nama)
      body.set("bidang", bidang)
      if (dokumen) body.set("dokumen", dokumen)
      const res = await fetch("/api/company/profil", { method: "PATCH", body })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      await lanjut("pending")
    } catch (err) {
      setError((err instanceof Error && err.message) || "Gagal mengirim pengajuan. Silakan coba lagi.")
      setMengirim(false)
    }
  }

  return (
    <form onSubmit={kirim} className="space-y-4">
      {alasan && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed">
          <p className="font-bold mb-1">Alasan dari BKK</p>
          <p>{alasan}</p>
        </div>
      )}
      <div>
        <label htmlFor="nama-perusahaan" className="block text-xs font-semibold text-zinc-700 mb-1.5">
          Nama Perusahaan
        </label>
        <input
          id="nama-perusahaan"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          minLength={2}
          className={AUTH_INPUT}
          required
        />
      </div>
      <div>
        <label htmlFor="bidang-usaha" className="block text-xs font-semibold text-zinc-700 mb-1.5">
          Bidang Usaha
        </label>
        <select
          id="bidang-usaha"
          value={bidang}
          onChange={(e) => setBidang(e.target.value)}
          className={AUTH_INPUT}
        >
          <option value="">Pilih bidang usaha (opsional)</option>
          {pilihanBidang(bidangLama).map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="dokumen-legalitas" className="block text-xs font-semibold text-zinc-700 mb-1.5">
          Dokumen Legalitas
        </label>
        <input
          id="dokumen-legalitas"
          type="file"
          accept={ACCEPT_DOKUMEN}
          onChange={(e) => setDokumen(e.target.files?.[0] ?? null)}
          className={`${AUTH_INPUT} file:mr-3 file:rounded file:border-0 file:bg-zinc-100 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-zinc-700`}
        />
        <p className="text-[11px] text-zinc-500 mt-1">
          PDF, JPG, atau PNG, maksimal 5 MB.{" "}
          {dokumenLama && (
            <a href={dokumenLama} target="_blank" rel="noopener noreferrer" className="text-[#a61743] underline">
              Lihat dokumen saat ini
            </a>
          )}
        </p>
      </div>
      {error && (
        <p role="alert" className="text-xs text-rose-700">
          {error}
        </p>
      )}
      <button type="submit" disabled={!siap || mengirim} className={AUTH_BUTTON}>
        {mengirim ? "Mengirim..." : "Ajukan Ulang"}
      </button>
    </form>
  )
}
