import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import prisma from "@/lib/prisma"
import { Role } from "@prisma/client"
import { hapusDokumen, simpanDokumen } from "@/lib/dokumen-mitra"
import { notifyBkk } from "@/lib/activity"
import { emailAktif } from "@/lib/email"
import { rateLimit } from "@/lib/rate-limit"
import { kirimTautanVerifikasi } from "@/lib/tautan-email"

/**
 * POST /api/mitra/daftar
 * Registrasi perusahaan baru sebagai mitra Kandaga (multipart/form-data; `dokumen` opsional).
 *
 * Alur:
 * 1. Validasi semua field wajib
 * 2. Cek duplikasi email
 * 3. Hash password dengan bcrypt
 * 4. Buat Users (role=Company) + Company (status=pending) dalam 1 transaksi
 * 5. Return user ID + pesan sukses — JANGAN langsung login
 *
 * Setelah sukses, user diarahkan ke /mitra/menunggu (bukan dashboard).
 * Dashboard baru bisa diakses setelah BKK menyetujui status_verifikasi.
 */
export async function POST(req: Request) {
  // Endpoint ini tanpa login dan menulis berkas ke disk, jadi perlu dibatasi.
  const tunggu = rateLimit(req, "mitra-daftar", 10)
  if (tunggu) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan pendaftaran. Silakan coba lagi beberapa menit lagi." },
      { status: 429, headers: { "Retry-After": String(tunggu) } }
    )
  }

  let dokumenUrl: string | null = null
  try {
    const form = await req.formData().catch(() => null)
    if (!form) {
      return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 })
    }
    const teks = (k: string) => {
      const v = form.get(k)
      return typeof v === "string" ? v : ""
    }
    const namaKontak = teks("namaKontak")
    const email = teks("email")
    const password = teks("password")
    const namaPerusahaan = teks("namaPerusahaan")
    const bidang = teks("bidang")
    const dokumen = form.get("dokumen")

    // ── Validasi field wajib ──────────────────────────────────────────
    const missingFields: string[] = []
    if (!namaKontak?.trim())      missingFields.push("Nama kontak")
    if (!email?.trim())           missingFields.push("Email")
    if (!password?.trim())        missingFields.push("Password")
    if (!namaPerusahaan?.trim())  missingFields.push("Nama perusahaan")

    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Field berikut wajib diisi: ${missingFields.join(", ")}` },
        { status: 400 }
      )
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password minimal 8 karakter." },
        { status: 400 }
      )
    }

    // Validasi format email sederhana
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return NextResponse.json(
        { error: "Format email tidak valid." },
        { status: 400 }
      )
    }

    // ── Cek duplikasi email ───────────────────────────────────────────
    const existing = await prisma.users.findFirst({
      where: { email: email.trim().toLowerCase() },
      // Hanya perlu tahu ada/tidak — jangan tarik seluruh baris user.
      select: { id: true },
    })
    if (existing) {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Gunakan email lain atau masuk ke akun yang ada." },
        { status: 409 }
      )
    }

    if (dokumen instanceof File && dokumen.size > 0) {
      const hasil = await simpanDokumen(dokumen)
      if ("error" in hasil) return NextResponse.json({ error: hasil.error }, { status: 400 })
      dokumenUrl = hasil.url
    }

    // ── Hash password ─────────────────────────────────────────────────
    const passwordHash = await bcrypt.hash(password, 12)

    // ── Buat Users + Company dalam 1 transaksi ────────────────────────
    const result = await prisma.$transaction(async (tx) => {
      // 1. Buat akun user dengan role Company
      const user = await tx.users.create({
        data: {
          name:         namaKontak.trim(),
          email:        email.trim().toLowerCase(),
          passwordHash,
          emailPending: emailAktif(),
          role:         Role.Company,
          status:       "aktif",
        },
      })

      // 2. Buat profil perusahaan — status verifikasi default "pending"
      const company = await tx.company.create({
        data: {
          userId:             user.id,
          name:               namaPerusahaan.trim(),
          field:              bidang?.trim() || null,
          documentUrl:        dokumenUrl,
          verificationStatus: "pending",
        },
      })

      return { user, userId: user.id, companyName: company.name }
    })
    if (result.user.emailPending) kirimTautanVerifikasi(result.user)
    await notifyBkk({
      type: "verifikasi",
      title: "Pendaftaran mitra baru",
      content: `${result.companyName} mendaftar sebagai mitra dan menunggu verifikasi.`,
    })

    return NextResponse.json(
      {
        message: "Pendaftaran berhasil. Akun Anda sedang menunggu verifikasi Koordinator BKK.",
        userId:  result.userId,
        company: result.companyName,
      },
      { status: 201 }
    )
  } catch (err) {
    console.error("[/api/mitra/daftar]", err)
    await hapusDokumen(dokumenUrl)
    return NextResponse.json(
      { error: "Terjadi kesalahan server. Coba lagi beberapa saat." },
      { status: 500 }
    )
  }
}
