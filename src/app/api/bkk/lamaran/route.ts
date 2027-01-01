/**
 * PATCH /api/bkk/lamaran — putuskan lamaran siswa ke sebuah lowongan.
 *
 * Body: { id, action: "teruskan" | "tolak", catatan? }
 * - "tolak" wajib disertai catatan (min. 10 karakter)
 * - Keputusan bersifat final, sama seperti /api/bkk/kontak
 *
 * Daftar pelamar ikut terkirim di GET /api/bkk/lowongan.
 */

import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireRole } from "@/lib/api-auth"
import { notify } from "@/lib/activity"

const MIN_CATATAN = 10

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireRole(["bkk"])
    if (auth.error) return auth.error

    const body = await req.json().catch(() => ({}))
    const id = typeof body.id === "string" ? body.id : ""
    const catatan = typeof body.catatan === "string" ? body.catatan.trim() : ""

    if (!id || (body.action !== "teruskan" && body.action !== "tolak")) {
      return NextResponse.json(
        { error: 'id wajib diisi dan action harus "teruskan" atau "tolak".' },
        { status: 400 }
      )
    }
    const diteruskan = body.action === "teruskan"

    if (!diteruskan && catatan.length < MIN_CATATAN) {
      return NextResponse.json(
        { error: `Alasan penolakan wajib diisi minimal ${MIN_CATATAN} karakter.` },
        { status: 400 }
      )
    }

    // Syarat status di dalam update mencegah dua petugas memutuskan lamaran yang sama.
    const { count } = await prisma.internshipApplications.updateMany({
      where: { id, status: "terkirim" },
      data: {
        status: diteruskan ? "diteruskan" : "ditolak",
        bkkNotes: catatan || null,
        reviewedAt: new Date(),
      },
    })
    if (count === 0) {
      return NextResponse.json(
        { error: "Lamaran tidak ditemukan atau sudah diputuskan." },
        { status: 409 }
      )
    }

    const lamaran = await prisma.internshipApplications.findUnique({
      where: { id },
      select: { studentId: true, posting: { select: { role: true, company: true } } },
    })
    if (lamaran) {
      const posisi = `${lamaran.posting.role} di ${lamaran.posting.company}`
      await notify({
        userId: lamaran.studentId,
        type: "lowongan",
        title: diteruskan ? "Lamaran Anda diteruskan ke perusahaan" : "Lamaran Anda belum dapat diteruskan",
        content: `Lamaran ${posisi}: ${
          diteruskan ? "BKK telah meneruskannya ke perusahaan." : "BKK tidak meneruskannya."
        }${catatan ? ` Catatan BKK: ${catatan}` : ""}`,
      })
    }

    return NextResponse.json({ success: true, message: diteruskan ? "Lamaran diteruskan." : "Lamaran ditolak." })
  } catch (error) {
    console.error("Error in PATCH /api/bkk/lamaran:", error)
    return NextResponse.json({ error: "Gagal memproses lamaran." }, { status: 500 })
  }
}
