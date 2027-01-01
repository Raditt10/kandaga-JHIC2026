import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { emailAktif } from "@/lib/email"
import { batasi, rateLimit } from "@/lib/rate-limit"
import { kirimTautanReset } from "@/lib/tautan-email"

/** POST { email } → kirim tautan reset. Jawabannya sama, terdaftar atau tidak. */
export async function POST(req: Request) {
  if (!emailAktif()) {
    return NextResponse.json(
      { error: "Reset lewat email belum diaktifkan. Hubungi admin sekolah untuk mengatur ulang kata sandi." },
      { status: 503 }
    )
  }
  const tunggu = rateLimit(req, "lupa-sandi", 20)
  if (tunggu) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Silakan coba lagi beberapa menit lagi." },
      { status: 429, headers: { "Retry-After": String(tunggu) } }
    )
  }

  const body = await req.json().catch(() => null)
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : ""
  if (!email) return NextResponse.json({ error: "Email wajib diisi." }, { status: 400 })

  const user = await prisma.users.findUnique({
    where: { email },
    select: { id: true, email: true, passwordHash: true, status: true },
  })
  if (user?.status === "aktif" && !batasi(`lupa-sandi:${user.id}`, 3)) kirimTautanReset(user)

  return NextResponse.json({
    message: "Jika email itu terdaftar, tautan untuk membuat kata sandi baru sudah dikirim. Periksa juga folder spam.",
  })
}
