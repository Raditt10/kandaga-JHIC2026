import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { emailAktif } from "@/lib/email"
import { batasi, rateLimit } from "@/lib/rate-limit"
import { bacaToken, kirimTautanVerifikasi } from "@/lib/tautan-email"

/**
 * POST { token }      → tandai email sudah terverifikasi
 * POST { identifier } → kirim ulang tautan (email atau username, seperti saat login)
 */
export async function POST(req: Request) {
  const tunggu = rateLimit(req, "verifikasi", 60)
  if (tunggu) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Silakan coba lagi beberapa menit lagi." },
      { status: 429, headers: { "Retry-After": String(tunggu) } }
    )
  }

  const body = await req.json().catch(() => null)
  if (body?.token) {
    const user = await bacaToken("verifikasi", body.token)
    if (!user) {
      return NextResponse.json(
        { error: "Tautan tidak berlaku atau kedaluwarsa. Coba masuk untuk meminta tautan baru." },
        { status: 400 }
      )
    }
    await prisma.users.update({ where: { id: user.id }, data: { emailPending: false } })
    return NextResponse.json({ message: "Email terverifikasi. Silakan masuk." })
  }

  const identifier = typeof body?.identifier === "string" ? body.identifier.trim() : ""
  if (!identifier) return NextResponse.json({ error: "Email atau username wajib diisi." }, { status: 400 })
  if (!emailAktif()) {
    return NextResponse.json({ error: "Pengiriman email sedang tidak aktif. Hubungi admin sekolah." }, { status: 503 })
  }

  const user = await prisma.users.findFirst({
    where: { emailPending: true, status: "aktif", OR: [{ email: identifier }, { name: identifier }] },
    select: { id: true, email: true, passwordHash: true },
  })
  if (user && !batasi(`verifikasi:${user.id}`, 3)) kirimTautanVerifikasi(user)
  return NextResponse.json({ message: "Jika akun itu menunggu verifikasi, tautannya sudah dikirim. Periksa juga folder spam." })
}
