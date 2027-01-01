"use client"

import { useState } from "react"
import AuthCard, { AUTH_BUTTON, AUTH_INPUT, kirimAuth } from "@/components/auth/AuthCard"

export default function LupaSandiPage() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [pesan, setPesan] = useState<{ ok: boolean; text: string } | null>(null)

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setPesan(await kirimAuth("/api/auth/lupa-sandi", { email }))
    setLoading(false)
  }

  return (
    <AuthCard
      judul="Lupa Kata Sandi"
      keterangan="Masukkan email akun Anda. Kami akan mengirim tautan untuk membuat kata sandi baru."
      pesan={pesan}
    >
      {!pesan?.ok && (
        <form onSubmit={kirim} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-zinc-700 mb-1.5">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className={AUTH_INPUT}
              required
            />
          </div>
          <button type="submit" disabled={loading} className={AUTH_BUTTON}>
            {loading ? "Mengirim..." : "Kirim Tautan"}
          </button>
        </form>
      )}
    </AuthCard>
  )
}
