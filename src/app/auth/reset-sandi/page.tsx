"use client"

import { use, useState } from "react"
import Link from "next/link"
import AuthCard, { AUTH_BUTTON, AUTH_INPUT, kirimAuth } from "@/components/auth/AuthCard"

export default function ResetSandiPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = use(searchParams)
  const [password, setPassword] = useState("")
  const [ulangi, setUlangi] = useState("")
  const [loading, setLoading] = useState(false)
  const [pesan, setPesan] = useState<{ ok: boolean; text: string } | null>(null)

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== ulangi) {
      setPesan({ ok: false, text: "Kedua kata sandi tidak sama." })
      return
    }
    setLoading(true)
    setPesan(await kirimAuth("/api/auth/reset-sandi", { token, password }))
    setLoading(false)
  }

  return (
    <AuthCard judul="Buat Kata Sandi Baru" keterangan="Gunakan minimal 8 karakter." pesan={pesan}>
      {pesan?.ok ? (
        <Link href="/auth/login" className={AUTH_BUTTON}>
          Masuk
        </Link>
      ) : (
        <form onSubmit={simpan} className="space-y-4">
          <div>
            <label htmlFor="password" className="block text-xs font-semibold text-zinc-700 mb-1.5">
              Kata Sandi Baru
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={AUTH_INPUT}
              required
            />
          </div>
          <div>
            <label htmlFor="ulangi" className="block text-xs font-semibold text-zinc-700 mb-1.5">
              Ulangi Kata Sandi Baru
            </label>
            <input
              id="ulangi"
              type="password"
              autoComplete="new-password"
              value={ulangi}
              onChange={(e) => setUlangi(e.target.value)}
              className={AUTH_INPUT}
              required
            />
          </div>
          <button type="submit" disabled={loading} className={AUTH_BUTTON}>
            {loading ? "Menyimpan..." : "Simpan Kata Sandi"}
          </button>
          <p className="text-center text-xs text-zinc-500">
            Tautan tidak berlaku?{" "}
            <Link href="/auth/lupa-sandi" className="font-semibold text-[#a61743] underline underline-offset-2">
              Minta yang baru
            </Link>
          </p>
        </form>
      )}
    </AuthCard>
  )
}
