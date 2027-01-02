import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/api-auth";
import { KOLOM_STAF, bacaProfilStaf, simpanProfilStaf } from "@/lib/profil-staf";

export async function GET() {
  try {
    const auth = await requireRole(["bkk", "admin"]);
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
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Data koordinator BKK tidak ditemukan." }, { status: 404 });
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
        nip: staf.staffId,
        unitName: "Bursa Kerja Khusus & Kemitraan Industri",
        school: "SMK Negeri 13 Bandung",
        country: "Indonesia",
        address: staf.address,
        bio: staf.bio,
        photoUrl: staf.photoUrl,
      },
    });
  } catch (err) {
    console.error("[GET /api/bkk/profil] error:", err);
    return NextResponse.json({ error: "Gagal memuat profil BKK." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireRole(["bkk", "admin"]);
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));

    const photoUrl = await simpanProfilStaf(auth.userId, body, body.nip);

    return NextResponse.json({
      success: true,
      message: "Profil BKK berhasil diperbarui.",
      photoUrl,
    });
  } catch (err) {
    console.error("[PATCH /api/bkk/profil] error:", err);
    return NextResponse.json({ error: "Gagal memperbarui profil BKK." }, { status: 500 });
  }
}
