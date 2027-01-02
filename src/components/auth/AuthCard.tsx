import LatarAuth from "@/components/auth/LatarAuth"
import IkonKembali from "@/components/ui/IkonKembali"
import Link from "next/link"

export const AUTH_INPUT =
  "w-full px-3.5 py-2.5 rounded-md border border-zinc-200 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#a61743]/15 focus:border-[#a61743] transition bg-white"
export const AUTH_BUTTON =
  "w-full bg-[#242c4b] hover:bg-[#1a2038] text-white py-3 rounded-md text-sm font-semibold transition-colors duration-150 flex items-center justify-center disabled:opacity-70 cursor-pointer shadow-xs"

/** Kartu satu kolom untuk halaman akun singkat (lupa sandi, reset, verifikasi). */
export default function AuthCard({
  judul,
  keterangan,
  pesan,
  children,
}: {
  judul: string
  keterangan: string
  pesan: { ok: boolean; text: string } | null
  children?: React.ReactNode
}) {
  return (
    <main className="relative min-h-screen w-full bg-[#a61743] flex items-center justify-center p-4 font-sans overflow-hidden">
      <LatarAuth />
      <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.25)] p-6 sm:p-10">
        <Link
          href="/auth/login"
          aria-label="Kembali ke halaman masuk"
          className="w-8 h-8 mb-6 rounded-md bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-600 hover:text-zinc-900 transition"
        >
          <IkonKembali className="w-4 h-4" />
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">{judul}</h1>
        <p className="text-sm text-zinc-500 mt-2 mb-6">{keterangan}</p>
        {pesan && (
          <p
            role={pesan.ok ? "status" : "alert"}
            className={`mb-5 p-3 rounded-md border text-xs font-medium ${
              pesan.ok
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-rose-50 border-rose-200 text-rose-700"
            }`}
          >
            {pesan.text}
          </p>
        )}
        {children}
      </div>
    </main>
  )
}

export async function kirimAuth(url: string, body: object): Promise<{ ok: boolean; text: string }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    return { ok: res.ok, text: data.message ?? data.error }
  } catch {
    return { ok: false, text: "Terjadi kesalahan koneksi. Silakan coba lagi." }
  }
}
