/**
 * GET  /api/student/lowongan
 * POST /api/student/lowongan   Body: { id, message? } → lamar lewat BKK
 *
 * Daftar lowongan magang/PKL aktif untuk siswa: status "buka"/"terbatas" dan
 * belum lewat batas pendaftaran. Lowongan yang sudah dilamar siswa tetap
 * ditampilkan walau sudah tutup, supaya status lamarannya bisa dipantau.
 *
 * Memerlukan sesi login dengan role Student.
 *
 * Query params:
 *   ?major=RPL|TKJ|KA|Semua   (default: Semua — tampilkan semua jurusan)
 */

import { NextRequest, NextResponse } from "next/server"
import { Prisma } from "@prisma/client"
import prisma from "@/lib/prisma"
import { requireRole } from "@/lib/api-auth"
import { notifyBkk } from "@/lib/activity"

const MAX_PESAN = 1000

/** Syarat lowongan yang masih menerima lamaran. */
const masihBuka = () => ({
  status: { in: ["buka", "terbatas"] },
  OR: [{ deadline: null }, { deadline: { gte: new Date() } }],
})

export async function GET(req: NextRequest) {
  try {
    const auth = await requireRole(["student"])
    if (auth.error) return auth.error

    const major = req.nextUrl.searchParams.get("major")?.trim() ?? "Semua"

    const rows = await prisma.internshipPostings.findMany({
      where: {
        OR: [masihBuka(), { applications: { some: { studentId: auth.userId } } }],
        // Jika ada filter jurusan: tampilkan yang cocok + yang berlabel "Semua"
        ...(major !== "Semua" ? { majorTarget: { in: [major, "Semua"] } } : {}),
      },
      orderBy: [
        { status: "asc" },   // "buka" < "terbatas"
        { deadline: "asc" }, // deadline terdekat dulu; null ke bawah
        { createdAt: "desc" },
      ],
      select: {
        id: true,
        role: true,
        company: true,
        majorTarget: true,
        type: true,
        location: true,
        status: true,
        quota: true,
        deadline: true,
        description: true,
        createdAt: true,
        applications: {
          where: { studentId: auth.userId },
          select: { status: true, bkkNotes: true },
        },
      },
    })

    const postings = rows.map((r) => ({
      id: r.id,
      role: r.role,
      company: r.company,
      majorTarget: r.majorTarget,
      type: r.type,
      location: r.location,
      // Label UI yang ramah: "Buka Pendaftaran" / "Terbatas (X Kuota)" / "Tutup"
      statusLabel:
        r.status === "terbatas" && r.quota
          ? `Terbatas (${r.quota})`
          : r.status === "buka"
          ? "Buka Pendaftaran"
          : "Tutup",
      status: r.status,
      deadline: r.deadline
        ? r.deadline.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Jakarta",
          })
        : null,
      description: r.description ?? null,
      application: r.applications[0] ?? null,
    }))

    return NextResponse.json({ postings })
  } catch (error) {
    console.error("Error in GET /api/student/lowongan:", error)
    return NextResponse.json(
      { error: "Gagal memuat daftar lowongan." },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(["student"])
    if (auth.error) return auth.error

    const body = await req.json().catch(() => ({}))
    const id = typeof body.id === "string" ? body.id : ""
    const message = typeof body.message === "string" ? body.message.trim() : ""

    if (!id) {
      return NextResponse.json({ error: "Lowongan wajib dipilih." }, { status: 400 })
    }
    if (message.length > MAX_PESAN) {
      return NextResponse.json({ error: `Pesan maksimal ${MAX_PESAN} karakter.` }, { status: 400 })
    }

    const [posting, student] = await Promise.all([
      prisma.internshipPostings.findFirst({
        where: { id, ...masihBuka() },
        select: { role: true, company: true },
      }),
      prisma.student.findUnique({
        where: { userId: auth.userId },
        select: { class: true, user: { select: { name: true } } },
      }),
    ])
    if (!posting) {
      return NextResponse.json({ error: "Lowongan ini sudah tidak menerima lamaran." }, { status: 404 })
    }
    if (!student) {
      return NextResponse.json({ error: "Profil siswa belum lengkap. Hubungi administrator." }, { status: 400 })
    }

    try {
      await prisma.internshipApplications.create({
        data: { postingId: id, studentId: auth.userId, message: message || null },
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return NextResponse.json({ error: "Anda sudah melamar lowongan ini." }, { status: 409 })
      }
      throw error
    }

    await notifyBkk({
      type: "lowongan",
      title: "Lamaran magang baru",
      content: `${student.user.name} (${student.class}) melamar ${posting.role} di ${posting.company}. Tinjau di menu Lowongan Magang.`,
    })

    return NextResponse.json({ success: true, message: "Lamaran terkirim ke BKK." }, { status: 201 })
  } catch (error) {
    console.error("Error in POST /api/student/lowongan:", error)
    return NextResponse.json({ error: "Gagal mengirim lamaran." }, { status: 500 })
  }
}
