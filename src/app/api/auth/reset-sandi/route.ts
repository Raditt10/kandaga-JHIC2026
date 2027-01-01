import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import prisma from "@/lib/prisma"
import { audit } from "@/lib/activity"
import { rateLimit } from "@/lib/rate-limit"
import { bacaToken } from "@/lib/tautan-email"

const TIDAK_BERLAKU = "Tautan tidak berlaku, sudah dipakai, atau kedaluwarsa. Minta tautan baru."

/** POST { token, password } → simpan kata sandi baru. */
export async function POST(req: Request) {
  const tunggu = rateLimit(req, "reset-sandi", 30)
  if (tunggu) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan. Silakan coba lagi beberapa menit lagi." },
      { status: 429, headers: { "Retry-After": String(tunggu) } }
    )
  }

  const body = await req.json().catch(() => null)
  const password = body?.password
  if (typeof password !== "string" || password.length < 8) {
    return NextResponse.json({ error: "Kata sandi minimal 8 karakter." }, { status: 400 })
  }
  const user = await bacaToken("reset", body?.token)
  if (!user) return NextResponse.json({ error: TIDAK_BERLAKU }, { status: 400 })

  // Hash lama ikut disyaratkan supaya satu tautan tidak bisa dipakai dua kali bersamaan.
  const { count } = await prisma.users.updateMany({
    where: { id: user.id, passwordHash: user.passwordHash },
    data: { passwordHash: await bcrypt.hash(password, 12), emailPending: false },
  })
  if (count === 0) return NextResponse.json({ error: TIDAK_BERLAKU }, { status: 400 })

  await audit({ userId: user.id, action: "akun.reset_password", entity: "users", entityId: user.id })
  return NextResponse.json({ message: "Kata sandi berhasil diubah. Silakan masuk." })
}
