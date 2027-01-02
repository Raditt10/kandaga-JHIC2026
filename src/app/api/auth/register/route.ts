import { NextResponse } from "next/server"
import { Role } from "@prisma/client"
import bcrypt from 'bcryptjs'
import prisma from '@/lib/prisma'
import { emailAktif } from '@/lib/email'
import { rateLimit } from '@/lib/rate-limit'
import { kirimTautanVerifikasi } from '@/lib/tautan-email'

export async function POST(req: Request) {
  // Batasnya longgar karena satu kelas bisa mendaftar dari IP sekolah yang sama.
  const tunggu = rateLimit(req, "register", 60)
  if (tunggu) {
    return NextResponse.json(
      { error: "Terlalu banyak pendaftaran. Silakan coba lagi beberapa menit lagi." },
      { status: 429, headers: { "Retry-After": String(tunggu) } }
    )
  }

  try {
    const body = await req.json()
    const { username, email, password } = body

    // Enforce 3 crucial non-nullable fields
    if (!username || typeof username !== "string" || !username.trim()) {
      return NextResponse.json(
        { error: "Username wajib diisi (non-nullable)" },
        { status: 400 }
      )
    }

    if (!email || typeof email !== "string" || !email.trim()) {
      return NextResponse.json(
        { error: "Email wajib diisi (non-nullable)" },
        { status: 400 }
      )
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Format email tidak valid." }, { status: 400 })
    }

    if (!password || typeof password !== "string" || !password.trim()) {
      return NextResponse.json(
        { error: "Password wajib diisi (non-nullable)" },
        { status: 400 }
      )
    }

    if (password.length < 8) {
      return NextResponse.json({ error: "Kata sandi minimal 8 karakter." }, { status: 400 })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const result = await prisma.users.create({
      data: {
        name: username,
        email,
        passwordHash: hashedPassword,
        emailPending: emailAktif(),
        // Endpoint publik: role dari body sengaja diabaikan agar tak ada yang bisa mendaftar sebagai admin.
        role: Role.Student
      }
    })

    if (result.emailPending) kirimTautanVerifikasi(result)

    return NextResponse.json(
      {
        message: "Registrasi berhasil!",
        perluVerifikasi: result.emailPending,
        user: {
          id: result.id,
          username: result.name,
          email: result.email,
          role: result.role,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    if (error && typeof error === "object" && (error as { code?: string }).code === "P2002") {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan masuk atau gunakan Lupa kata sandi." },
        { status: 409 }
      )
    }
    console.log(error)
    return NextResponse.json(
      { error: "terjadi kesalahan saat registrasi akun. " },
      { status: 500 }
    )
  }
}
