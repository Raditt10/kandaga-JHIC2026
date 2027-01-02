/**
 * Lingkup kerja guru pembimbing.
 *
 * AGENTS.md §5: guru hanya mengurasi karya pada jurusannya sendiri, dan
 * hanya guru yang boleh memberi badge (3 tier pertama). Modul ini menentukan
 * jurusan guru dari sesi, lalu menerjemahkannya ke `ProjectType`.
 *
 * Dipakai bersama oleh /api/teacher/projects dan /api/teacher/projects/[id]
 * supaya aturan lingkupnya hanya ada di satu tempat.
 */

import prisma from "@/lib/prisma"
import { notify } from "@/lib/activity"
import type { ProjectType } from "@prisma/client"

/** Nama jurusan di tabel `majors` → nilai enum ProjectType. */
export const MAJOR_TO_PROJECT_TYPE: Record<string, ProjectType> = {
  "RPL": "RPL",
  "TKJ": "TKJ",
  "Analis Kimia": "KA",
}

export type TeacherScope = {
  /** Profil guru; null bila akun ber-role teacher belum punya baris di `teachers`. */
  teacher: { userId: string; majorId: string; majorName: string | null } | null
  /** Jenis karya yang boleh dikurasi. null = tidak ada jurusan terdeteksi. */
  projectType: ProjectType | null
}

export async function resolveTeacherScope(userId: string): Promise<TeacherScope> {
  const teacher = await prisma.teacher.findUnique({
    where: { userId },
    include: { major: true },
  })

  if (!teacher) return { teacher: null, projectType: null }

  const majorName = teacher.major?.name ?? null
  const projectType = majorName ? MAJOR_TO_PROJECT_TYPE[majorName] ?? null : null

  return {
    teacher: { userId: teacher.userId, majorId: teacher.majorId, majorName },
    projectType,
  }
}

/**
 * Kirim notifikasi ke guru yang mengurus sebuah karya.
 *
 * Tujuannya guru pembimbing karya itu. Kalau pembimbing kosong, nonaktif, atau
 * beda jurusan (tidak berwenang mengurasi), semua guru di jurusannya diberi tahu.
 */
export async function notifyGuru(
  project: { type: ProjectType; advisorId: string | null },
  pesan: { title: string; content: string }
): Promise<void> {
  try {
    const guru = await prisma.teacher.findMany({
      where: {
        user: { status: "aktif", role: "Teacher" },
        major: {
          name: {
            in: Object.keys(MAJOR_TO_PROJECT_TYPE).filter((m) => MAJOR_TO_PROJECT_TYPE[m] === project.type),
          },
        },
      },
      select: { userId: true },
    })
    const pembimbing = guru.filter((g) => g.userId === project.advisorId)
    await notify(
      (pembimbing.length > 0 ? pembimbing : guru).map((g) => ({
        userId: g.userId,
        type: "karya",
        ...pesan,
      }))
    )
  } catch (error) {
    console.error("[notifyGuru]", error)
  }
}

/** Beri tahu guru bahwa ada karya yang masuk antrean kurasi. */
export async function notifyGuruPengajuan(
  project: { title: string; type: ProjectType; advisorId: string | null },
  namaSiswa: string,
  ulang = false
): Promise<void> {
  await notifyGuru(project, {
    title: ulang ? "Karya diajukan ulang" : "Karya baru menunggu kurasi",
    content: `${namaSiswa} ${ulang ? "mengajukan ulang" : "mengajukan"} "${project.title}". Tinjau di antrean kurasi.`,
  })
}

type ProjectWithRelations = {
  id: string
  title: string
  tagline: string | null
  description: string | null
  bludNotes: string | null
  type: ProjectType | null
  status: string
  score: number | null
  reviewNotes: string | null
  coverImage: string | null
  createdAt: Date
  publishedAt: Date | null
  deleteRequestedAt: Date | null
  student: { class: string | null; user: { name: string } | null } | null
  advisor: { user: { name: string } | null } | null
  media: { url: string }[]
  tools: { name: string; tool: { name: string } | null }[]
  badges: { badge: { id: number; name: string; tier: string } | null; awardedAt: Date }[]
}

/** Bentuk data yang dipakai halaman /teacher. */
export function mapTeacherProject(p: ProjectWithRelations) {
  const typeLabel =
    p.type === "KA" ? "Analis Kimia" : p.type === "TKJ" ? "TKJ" : "RPL"

  return {
    id: p.id,
    title: p.title,
    tagline: p.tagline,
    bludNotes: p.bludNotes,
    summary: p.description ?? "Belum ada deskripsi dari siswa.",
    category: typeLabel,
    major: p.type ?? "RPL",
    majorLabel: typeLabel,
    studentName: p.student?.user?.name ?? "Siswa SMKN 13",
    studentClass: p.student?.class ?? "—",
    advisorName: p.advisor?.user?.name ?? "—",
    submittedAt: p.createdAt.toISOString(),
    publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
    deleteRequestedAt: p.deleteRequestedAt?.toISOString() ?? null,
    status: p.status,
    score: p.score,
    reviewNotes: p.reviewNotes,
    coverImage: p.coverImage,
    // Ikut terbit di galeri setelah disetujui, jadi kurator harus melihatnya.
    extraImages: p.media.map((m) => m.url).filter((url) => url !== p.coverImage),
    // Nama alat bebas dari siswa, jatuh ke master SkillTool bila kosong.
    techStack: p.tools.map((t) => t.name || t.tool?.name).filter(Boolean),
    // Badge yang sudah diberikan guru (maks 1 badge per tier, dan tier unik per karya).
    badges: p.badges
      .filter((b) => b.badge !== null && b.badge.tier !== "industri") // milik BKK
      .map((b) => ({
        badgeId:   b.badge!.id,
        name:      b.badge!.name,
        tier:      b.badge!.tier,
        awardedAt: b.awardedAt.toISOString(),
      })),
  }
}

export const TEACHER_PROJECT_INCLUDE = {
  student: { include: { user: true } },
  advisor: { include: { user: true } },
  media:   { orderBy: { order: "asc" } },
  tools:   { include: { tool: true } },
  badges:  { include: { badge: true } },
} as const
