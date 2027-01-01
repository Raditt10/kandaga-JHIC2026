import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth-options"
import prisma from "@/lib/prisma"
import { requireRole } from "@/lib/api-auth"
import { notifyBkk } from "@/lib/activity"

const MIN_BALASAN = 10
const MAX_BALASAN = 1000

/**
 * POST /api/company/minat
 * Ajukan permintaan kontak/minat ke karya siswa via BKK.
 *
 * Aturan bisnis (sesuai alurMitra.md §2 & AGENTS.md §5):
 * - Hanya company dengan verificationStatus "disetujui" yang bisa submit
 * - Karya harus berstatus approved dan tidak di-delete
 * - status awal permintaan selalu "terkirim" (tidak bisa diset manual)
 * - Perusahaan TIDAK pernah kontak siswa langsung — semua lewat BKK
 *
 * Body: { projectId, tujuan, pesan }
 * tujuan: "magang" | "kerja" | "kolaborasi"
 */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)

    // ── Auth guard ─────────────────────────────────────────────────
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 })
    }
    if (session.user.role?.toLowerCase() !== "company") {
      return NextResponse.json({ error: "Hanya akun perusahaan yang dapat mengajukan minat." }, { status: 403 })
    }
    if (session.user.verificationStatus !== "disetujui") {
      return NextResponse.json({
        error: "Akun Anda belum diverifikasi oleh BKK. Tunggu persetujuan sebelum mengajukan minat.",
      }, { status: 403 })
    }

    const { projectId, tujuan, pesan } = await req.json()

    // ── Validasi field ─────────────────────────────────────────────
    if (!projectId?.trim()) {
      return NextResponse.json({ error: "projectId wajib diisi." }, { status: 400 })
    }
    const validTujuan = ["magang", "kerja", "kolaborasi"]
    if (!tujuan || !validTujuan.includes(tujuan)) {
      return NextResponse.json({
        error: "Tujuan harus salah satu dari: magang, kerja, atau kolaborasi.",
      }, { status: 400 })
    }
    if (!pesan?.trim() || pesan.trim().length < 20) {
      return NextResponse.json({
        error: "Pesan minimal 20 karakter. Jelaskan kebutuhan dan konteks perusahaan Anda.",
      }, { status: 400 })
    }

    // ── Validasi karya ─────────────────────────────────────────────
    const project = await prisma.projects.findFirst({
      where: { id: projectId, status: "approved", deletedAt: null },
    })
    if (!project) {
      return NextResponse.json({
        error: "Karya tidak ditemukan atau tidak tersedia untuk diajukan.",
      }, { status: 404 })
    }

    // ── Cek duplikasi permintaan yang masih aktif ──────────────────
    const existing = await prisma.contactRequests.findFirst({
      where: {
        companyId: session.user.id,
        projectId,
        status: { in: ["terkirim", "ditinjau", "klarifikasi"] },
      },
    })
    if (existing) {
      return NextResponse.json({
        error: "Anda sudah memiliki permintaan aktif untuk karya ini. Pantau statusnya di Riwayat Permintaan.",
      }, { status: 409 })
    }

    // ── Insert permintaan kontak ───────────────────────────────────
    const request = await prisma.contactRequests.create({
      data: {
        companyId: session.user.id,
        projectId,
        purpose:   tujuan,
        message:   pesan.trim(),
        status:    "terkirim",
      },
      include: { company: { select: { name: true } } },
    })

    await notifyBkk({
      type:    "kontak",
      title:   "Permintaan kontak baru",
      content: `${request.company.name} mengajukan minat pada karya "${project.title}". Tinjau di Antrian Kontak.`,
    })

    return NextResponse.json(
      {
        message:   "Minat berhasil dikirim. BKK akan meninjau permintaan Anda.",
        requestId: request.id,
        status:    "terkirim",
      },
      { status: 201 }
    )
  } catch (err) {
    console.error("[POST /api/company/minat]", err)
    return NextResponse.json({ error: "Terjadi kesalahan server. Coba lagi." }, { status: 500 })
  }
}

/**
 * PATCH /api/company/minat
 * Balas klarifikasi BKK. Permintaan kembali ke antrean BKK sebagai "terkirim".
 *
 * Body: { id, balasan }
 */
export async function PATCH(req: Request) {
  try {
    const auth = await requireRole(["company"])
    if (auth.error) return auth.error

    const body    = await req.json().catch(() => ({}))
    const id      = typeof body.id === "string" ? body.id : ""
    const balasan = typeof body.balasan === "string" ? body.balasan.trim() : ""

    if (!id) {
      return NextResponse.json({ error: "id permintaan wajib diisi." }, { status: 400 })
    }
    if (balasan.length < MIN_BALASAN || balasan.length > MAX_BALASAN) {
      return NextResponse.json({
        error: `Balasan harus ${MIN_BALASAN}-${MAX_BALASAN} karakter.`,
      }, { status: 400 })
    }

    // Kepemilikan & status dicek di dalam update, jadi balasan ganda tidak lolos.
    const { count } = await prisma.contactRequests.updateMany({
      where: { id, companyId: auth.userId, status: "klarifikasi" },
      data:  { companyReply: balasan, status: "terkirim" },
    })
    if (count === 0) {
      return NextResponse.json({
        error: "Permintaan tidak ditemukan atau tidak sedang menunggu klarifikasi.",
      }, { status: 409 })
    }

    const kontak = await prisma.contactRequests.findUnique({
      where:  { id },
      select: { company: { select: { name: true } }, project: { select: { title: true } } },
    })
    if (kontak) {
      await notifyBkk({
        type:    "kontak",
        title:   "Klarifikasi dibalas perusahaan",
        content: `${kontak.company.name} membalas klarifikasi untuk karya "${kontak.project.title}". Tinjau di Antrian Kontak.`,
      })
    }

    return NextResponse.json({ message: "Balasan terkirim ke BKK.", status: "terkirim" })
  } catch (err) {
    console.error("[PATCH /api/company/minat]", err)
    return NextResponse.json({ error: "Terjadi kesalahan server." }, { status: 500 })
  }
}

/**
 * GET /api/company/minat
 * Ambil riwayat semua permintaan milik company yang login.
 */
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 })
    }
    if (session.user.role?.toLowerCase() !== "company") {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 })
    }

    const requests = await prisma.contactRequests.findMany({
      where:   { companyId: session.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        project: {
          include: {
            student: {
              include: {
                major: { select: { name: true } },
                user:  { select: { name: true } },
              },
            },
            media: { take: 1, orderBy: { order: "asc" } },
          },
        },
      },
    })

    const items = requests.map((r) => ({
      id:           r.id,
      status:       r.status,
      tujuan:       r.purpose,
      pesan:        r.message,
      catatanBkk:   r.bkkNotes,
      balasan:      r.companyReply,
      createdAt:    r.createdAt.toISOString(),
      updatedAt:    r.updatedAt.toISOString(),
      karya: {
        id:           r.project.id,
        title:        r.project.title,
        thumbnailUrl: r.project.media[0]?.url ?? null,
        jurusanNama:  r.project.student.major.name,
        siswaNama:    r.project.student.user.name,
        year:         r.project.year,
      },
    }))

    return NextResponse.json({ items })
  } catch (err) {
    console.error("[GET /api/company/minat]", err)
    return NextResponse.json({ error: "Terjadi kesalahan server." }, { status: 500 })
  }
}
