import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireRole } from "@/lib/api-auth"
import { audit, notify } from "@/lib/activity"
import { invalidateGalleryCache } from "@/lib/redis"

/**
 * POST /api/bkk/badge — beri atau cabut badge "Diminati Industri".
 *
 * Body: { projectId, beri: boolean }
 *
 * Hanya untuk karya tayang yang punya permintaan kontak yang sudah diteruskan, supaya
 * badge ini selalu berarti ada perusahaan nyata yang minatnya sudah ditinjau BKK.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(["bkk"])
    if (auth.error) return auth.error

    const body = await req.json().catch(() => null)
    const projectId = body?.projectId
    const beri = body?.beri
    if (typeof projectId !== "string" || typeof beri !== "boolean") {
      return NextResponse.json({ error: "projectId dan beri wajib diisi." }, { status: 400 })
    }

    const project = await prisma.projects.findFirst({
      where: { id: projectId, deletedAt: null },
      select: {
        title: true,
        status: true,
        studentId: true,
        contactRequests: { where: { status: "diteruskan" }, take: 1, select: { id: true } },
      },
    })
    if (!project) return NextResponse.json({ error: "Karya tidak ditemukan." }, { status: 404 })

    // Dibuat bila belum ada: database produksi belum tentu pernah menjalankan seed.
    const badge = await prisma.badges.upsert({
      where: { tier: "industri" },
      update: {},
      create: { tier: "industri", name: "Diminati Industri" },
    })

    let berubah: number
    if (beri) {
      if (project.status !== "approved" || project.contactRequests.length === 0) {
        return NextResponse.json(
          { error: "Badge ini hanya untuk karya tayang yang permintaan kontaknya sudah diteruskan ke siswa." },
          { status: 409 }
        )
      }
      // skipDuplicates: klik ganda tidak boleh mengirim dua notifikasi.
      const { count } = await prisma.projectsBadge.createMany({
        data: [{ projectId, badgeId: badge.id, awardedBy: auth.userId }],
        skipDuplicates: true,
      })
      berubah = count
      if (count) {
        await notify({
          userId: project.studentId,
          type: "badge",
          title: `Karya Anda mendapat badge "${badge.name}"`,
          content: `BKK memberi badge "${badge.name}" untuk karya "${project.title}". Badge ini tampil di galeri.`,
        })
      }
    } else {
      berubah = (await prisma.projectsBadge.deleteMany({ where: { projectId, badgeId: badge.id } })).count
    }

    if (berubah) {
      await audit({
        userId: auth.userId,
        action: beri ? "badge.award" : "badge.remove",
        entity: "projects",
        entityId: projectId,
        data: { title: project.title, tier: badge.tier },
      })
      await invalidateGalleryCache().catch((e) => console.warn("Cache galeri gagal dibersihkan:", e))
    }

    return NextResponse.json({
      message: beri ? `Badge "${badge.name}" diberikan.` : `Badge "${badge.name}" dicabut.`,
      diminatiIndustri: beri,
    })
  } catch (error) {
    console.error("[POST /api/bkk/badge]", error)
    return NextResponse.json({ error: "Gagal memproses badge." }, { status: 500 })
  }
}
