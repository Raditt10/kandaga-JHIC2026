/**
 * PATCH /api/teacher/projects/[id]
 *
 * Aksi kurasi guru:
 *   { action: "approve", score?, reviewNotes? }  → status "approved", tayang di galeri
 *   { action: "revisi",  reviewNotes }           → status "revisi", wajib catatan
 *   { action: "hapus" }                          → setujui permintaan hapus dari siswa
 *   { action: "tolak-hapus", reviewNotes }       → tolak permintaan hapus, wajib alasan
 *
 * Aturan yang ditegakkan:
 *   - hanya role teacher (AGENTS.md §5),
 *   - guru hanya boleh mengurasi karya pada jurusannya sendiri,
 *   - "revisi" wajib disertai catatan minimal 10 karakter supaya siswa tahu
 *     apa yang harus diperbaiki,
 *   - siswa pemilik karya menerima notifikasi, dan aksinya tercatat di audit log.
 */

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireTeacher } from "@/lib/api-auth";
import { resolveTeacherScope, mapTeacherProject, TEACHER_PROJECT_INCLUDE } from "@/lib/teacher-scope";
import { notify, audit } from "@/lib/activity";

const MIN_CATATAN = 10;

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireTeacher();
    if (auth.error) return auth.error;

    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "");

    if (!["approve", "revisi", "reject", "hapus", "tolak-hapus"].includes(action)) {
      return NextResponse.json(
        { error: 'Aksi harus "approve", "revisi", "reject", "hapus", atau "tolak-hapus".' },
        { status: 400 }
      );
    }

    const project = await prisma.projects.findUnique({
      where: { id },
      include: TEACHER_PROJECT_INCLUDE,
    });

    if (!project || project.deletedAt) {
      return NextResponse.json({ error: "Karya tidak ditemukan." }, { status: 404 });
    }

    const scope = await resolveTeacherScope(auth.userId);

    // Batas jurusan: guru TKJ tidak boleh mengurasi karya Analis Kimia.
    if (!scope.projectType || project.type !== scope.projectType) {
      return NextResponse.json(
        {
          error: `Karya ini bukan dari jurusan Anda (${
            scope.teacher?.majorName ?? "belum ada jurusan"
          }).`,
        },
        { status: 403 }
      );
    }

    const reviewNotes =
      typeof body.reviewNotes === "string" ? body.reviewNotes.trim() : "";

    if (reviewNotes.length > 0 && reviewNotes.length < MIN_CATATAN) {
      return NextResponse.json(
        { error: `Catatan minimal ${MIN_CATATAN} karakter.` },
        { status: 400 }
      );
    }

    if (action === "revisi" && reviewNotes.length < MIN_CATATAN) {
      return NextResponse.json(
        {
          error: `Catatan revisi wajib diisi (minimal ${MIN_CATATAN} karakter) supaya siswa tahu apa yang harus diperbaiki.`,
        },
        { status: 400 }
      );
    }

    // Penolakan permanen juga wajib disertai alasan yang jelas.
    if (action === "reject" && reviewNotes.length < MIN_CATATAN) {
      return NextResponse.json(
        {
          error: `Alasan penolakan wajib diisi (minimal ${MIN_CATATAN} karakter).`,
        },
        { status: 400 }
      );
    }

    if (action === "hapus" || action === "tolak-hapus") {
      const setuju = action === "hapus";
      if (!setuju && reviewNotes.length < MIN_CATATAN) {
        return NextResponse.json(
          { error: `Alasan penolakan wajib diisi (minimal ${MIN_CATATAN} karakter).` },
          { status: 400 }
        );
      }

      const { count } = await prisma.projects.updateMany({
        where: { id, deletedAt: null, deleteRequestedAt: { not: null } },
        data: setuju ? { deletedAt: new Date() } : { deleteRequestedAt: null },
      });
      if (count === 0) {
        return NextResponse.json(
          { error: "Tidak ada permintaan hapus yang menunggu untuk karya ini." },
          { status: 409 }
        );
      }

      // Alasan hanya lewat notifikasi: `reviewNotes` karya tampil di galeri publik.
      await notify({
        userId:  project.studentId,
        type:    "karya",
        title:   setuju ? "Permintaan hapus disetujui" : "Permintaan hapus ditolak",
        content: setuju
          ? `"${project.title}" sudah dihapus dari Galeri Kandaga.`
          : `"${project.title}" tetap tayang. Alasan guru: ${reviewNotes}`,
      });
      await audit({
        userId:   auth.userId,
        action:   setuju ? "project.delete_approved" : "project.delete_rejected",
        entity:   "projects",
        entityId: id,
        data:     { title: project.title, alasan: reviewNotes || null },
      });
      if (setuju) {
        const { invalidateGalleryCache } = await import("@/lib/redis");
        await invalidateGalleryCache().catch((e) => console.warn("Cache invalidation error:", e));
      }

      return NextResponse.json({
        success: true,
        message: setuju ? "Karya dihapus dari galeri." : "Permintaan hapus ditolak. Siswa sudah diberi tahu.",
      });
    }

    // Nilai kurasi 0-100, opsional.
    let score: number | null | undefined = undefined;
    if (body.score !== undefined && body.score !== null && body.score !== "") {
      const parsed = Number(body.score);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
        return NextResponse.json(
          { error: "Nilai harus berupa angka 0-100." },
          { status: 400 }
        );
      }
      score = Math.round(parsed);
    }

    const approved = action === "approve";
    const rejected = action === "reject";

    const updated = await prisma.projects.update({
      where: { id },
      data: {
        status:      approved ? "approved" : rejected ? "rejected" : "revisi",
        reviewedBy:  auth.userId,
        publishedAt: approved ? new Date() : null,
        // Karya yang turun dari galeri bisa dihapus siswa sendiri, jadi permintaannya gugur.
        ...(approved ? {} : { deleteRequestedAt: null }),
        reviewNotes: reviewNotes.length > 0 ? reviewNotes : null,
        ...(score !== undefined ? { score } : {}),
      },
      include: TEACHER_PROJECT_INCLUDE,
    });

    const notifTitle = approved
      ? "Karya Anda disetujui"
      : rejected
      ? "Karya Anda ditolak"
      : "Karya Anda perlu revisi";

    const notifContent = approved
      ? `"${updated.title}" sudah diverifikasi dan tayang di Galeri Kandaga.`
      : rejected
      ? `"${updated.title}" ditolak oleh guru pembimbing. Alasan: ${reviewNotes}`
      : `"${updated.title}" dikembalikan untuk revisi. Catatan guru: ${reviewNotes}`;

    await notify({
      userId:  updated.studentId,
      type:    "karya",
      title:   notifTitle,
      content: notifContent,
    });

    await audit({
      userId:   auth.userId,
      action:   approved ? "project.approve" : rejected ? "project.reject" : "project.revisi",
      entity:   "projects",
      entityId: updated.id,
      data:     { title: updated.title, score: score ?? null },
    });

    // Invalidate Redis gallery cache
    try {
      const { invalidateGalleryCache } = await import("@/lib/redis");
      await invalidateGalleryCache();
    } catch (cacheErr) {
      console.warn("Cache invalidation error:", cacheErr);
    }

    return NextResponse.json(
      { success: true, project: mapTeacherProject(updated) },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error in PATCH /api/teacher/projects/[id]:", error);
    return NextResponse.json({ error: "Gagal menyimpan hasil kurasi." }, { status: 500 });
  }
}
