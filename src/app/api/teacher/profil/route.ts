import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/api-auth";
import { KOLOM_STAF, bacaProfilStaf, simpanProfilStaf } from "@/lib/profil-staf";

export async function GET() {
  try {
    const auth = await requireRole(["teacher", "admin"]);
    if (auth.error) return auth.error;

    const user = await prisma.users.findUnique({
      where: { id: auth.userId },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        createdAt: true,
        ...KOLOM_STAF,
        teacherProfile: {
          select: {
            nip: true,
            major: {
              select: {
                id: true,
                name: true,
                fullName: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Data pengajar tidak ditemukan." }, { status: 404 });
    }

    const staf = await bacaProfilStaf(user);

    const nameParts = (user.name || "").trim().split(" ");
    const firstName = nameParts[0] || "";
    const lastName = nameParts.slice(1).join(" ") || "";

    return NextResponse.json({
      success: true,
      profile: {
        id: user.id,
        firstName,
        lastName,
        fullName: user.name,
        email: user.email,
        phone: staf.phone,
        nip: user.teacherProfile?.nip || "",
        majorName: user.teacherProfile?.major?.name || "",
        majorFullName: user.teacherProfile?.major?.fullName || "",
        school: "SMK Negeri 13 Bandung",
        country: "Indonesia",
        address: staf.address,
        bio: staf.bio,
        photoUrl: staf.photoUrl,
      },
    });
  } catch (err) {
    console.error("[GET /api/teacher/profil] error:", err);
    return NextResponse.json({ error: "Gagal memuat profil guru." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireRole(["teacher", "admin"]);
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    const { nip } = body;

    // Diproses lebih dulu supaya NIP bentrok tidak meninggalkan simpanan setengah jadi.
    if (typeof nip === "string") {
      try {
        await prisma.teacher.updateMany({ where: { userId: auth.userId }, data: { nip: nip.trim() || null } });
      } catch (err) {
        if ((err as { code?: string }).code !== "P2002") throw err;
        return NextResponse.json({ error: "NIP sudah dipakai akun guru lain." }, { status: 409 });
      }
    }

    const photoUrl = await simpanProfilStaf(auth.userId, body);

    return NextResponse.json({
      success: true,
      message: "Profil guru berhasil diperbarui.",
      photoUrl,
    });
  } catch (err) {
    console.error("[PATCH /api/teacher/profil] error:", err);
    return NextResponse.json({ error: "Gagal memperbarui profil guru." }, { status: 500 });
  }
}
