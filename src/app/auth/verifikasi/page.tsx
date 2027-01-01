"use client"

import { use, useState } from "react"
import Link from "next/link"
import AuthCard, { AUTH_BUTTON, kirimAuth } from "@/components/auth/AuthCard"

export default function VerifikasiEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "-" } = use(searchParams)
  const [loading, setLoading] = useState(false)
  const [pesan, setPesan] = useState<{ ok: boolean; text: string } | null>(null)

  const verifikasi = async () => {
    setLoading(true)
    setPesan(await kirimAuth("/api/auth/verifikasi", { token }))
    setLoading(false)
  }

  // Perlu ditekan: pemindai tautan di layanan email bisa membuka halaman ini lebih dulu.
  return (
    <AuthCard
      judul="Verifikasi Email"
      keterangan="Tekan tombol di bawah untuk memastikan alamat email ini milik Anda."
      pesan={pesan}
    >
      {pesan ? (
        <Link href="/auth/login" className={AUTH_BUTTON}>
          Ke Halaman Masuk
        </Link>
      ) : (
        <button type="button" onClick={verifikasi} disabled={loading} className={AUTH_BUTTON}>
          {loading ? "Memproses..." : "Verifikasi Email Saya"}
        </button>
      )}
    </AuthCard>
  )
}
