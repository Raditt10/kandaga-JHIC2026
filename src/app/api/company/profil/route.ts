import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth-options"
import prisma from "@/lib/prisma"
import { hapusDokumen, simpanDokumen } from "@/lib/dokumen-mitra"
import { audit, notifyBkk } from "@/lib/activity"

/**
 * GET /api/company/profil  → ambil data profil perusahaan yang login
 * PATCH /api/company/profil → update nama, bidang, dokumen (multipart/form-data)
 *
 *   `ajukanUlang=1` → pengajuan yang ditolak kembali ke antrean BKK
 *
 * Sesuai alurMitra.md §2:
 * - status_verifikasi, verified_by, verified_at adalah READ-ONLY dari sisi perusahaan
 * - Trigger perusahaan_guard di DB juga melindungi kolom-kolom itu
 */

async function getVerifiedCompany(req?: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null
  if (session.user.role?.toLowerCase() !== "company") return null
  return session.user.id
}

export async function GET() {
  try {
    const userId = await getVerifiedCompany()
    if (!userId) return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 })

    const company = await prisma.company.findUnique({
      where: { userId },
      include: {
        user: { select: { name: true, email: true, createdAt: true } },
      },
    })

    if (!company) return NextResponse.json({ error: "Profil tidak ditemukan." }, { status: 404 })

    return NextResponse.json({
      namaKontak:        company.user.name,
      email:             company.user.email,
      terdaftarPada:     company.user.createdAt.toISOString(),
      namaPerusahaan:    company.name,
      bidang:            company.field,
      dokumenUrl:        company.documentUrl,
      // Read-only — hanya tampil, tidak bisa diedit
      verificationStatus: company.verificationStatus,
      catatanVerifikasi:  company.catatanVerifikasi,
    })
  } catch (err) {
    console.error("[GET /api/company/profil]", err)
    return NextResponse.json({ error: "Terjadi kesalahan server." }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const userId = await getVerifiedCompany()
    if (!userId) return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 })

    const form = await req.formData().catch(() => null)
    if (!form) return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 })
    const teks = (k: string) => {
      const v = form.get(k)
      return typeof v === "string" ? v : undefined
    }
    const namaPerusahaan = teks("namaPerusahaan")
    const bidang = teks("bidang")
    const dokumen = form.get("dokumen")
    const ajukanUlang = teks("ajukanUlang") === "1"

    // Validasi field yang bisa diedit
    if (namaPerusahaan !== undefined && (!namaPerusahaan?.trim() || namaPerusahaan.trim().length < 2)) {
      return NextResponse.json({ error: "Nama perusahaan minimal 2 karakter." }, { status: 400 })
    }

    const lama = await prisma.company.findUnique({ where: { userId }, select: { documentUrl: true } })
    if (!lama) return NextResponse.json({ error: "Profil tidak ditemukan." }, { status: 404 })

    let dokumenBaru: string | null = null
    if (dokumen instanceof File && dokumen.size > 0) {
      const hasil = await simpanDokumen(dokumen)
      if ("error" in hasil) return NextResponse.json({ error: hasil.error }, { status: 400 })
      dokumenBaru = hasil.url
    }

    // Update — hanya field yang diizinkan
    // Trigger perusahaan_guard di DB secara otomatis mencegah perubahan
    // pada status_verifikasi, verified_by, verified_at dari sisi perusahaan
    const updated = await prisma.company.update({
      where: { userId, ...(ajukanUlang ? { verificationStatus: "ditolak" } : {}) },
      data: {
        // Catatan penolakan dibiarkan supaya BKK tahu apa yang harus diperbaiki.
        ...(ajukanUlang ? { verificationStatus: "pending" } : {}),
        ...(namaPerusahaan?.trim() ? { name: namaPerusahaan.trim() } : {}),
        ...(bidang !== undefined ? { field: bidang?.trim() || null } : {}),
        ...(dokumenBaru ? { documentUrl: dokumenBaru } : {}),
      },
    }).catch(async (e) => {
      await hapusDokumen(dokumenBaru)
      if (ajukanUlang && e?.code === "P2025") return null
      throw e
    })
    if (!updated) {
      return NextResponse.json({ error: "Hanya pengajuan yang ditolak yang bisa diajukan ulang." }, { status: 409 })
    }
    if (dokumenBaru) await hapusDokumen(lama.documentUrl)

    if (ajukanUlang) {
      await notifyBkk({
        type: "verifikasi",
        title: "Pengajuan ulang mitra",
        content: `${updated.name} memperbaiki pengajuannya dan menunggu verifikasi ulang.`,
      })
      await audit({ userId, action: "company.ajukan_ulang", entity: "companies", entityId: userId })
    } else if (dokumenBaru && updated.verificationStatus === "disetujui") {
      await notifyBkk({
        type: "verifikasi",
        title: "Dokumen mitra diganti",
        content: `${updated.name} mengganti dokumen legalitasnya setelah disetujui.`,
      })
    }

    return NextResponse.json({
      message:        "Profil berhasil diperbarui.",
      namaPerusahaan: updated.name,
      bidang:         updated.field,
      dokumenUrl:     updated.documentUrl,
    })
  } catch (err) {
    console.error("[PATCH /api/company/profil]", err)
    return NextResponse.json({ error: "Terjadi kesalahan server." }, { status: 500 })
  }
}
