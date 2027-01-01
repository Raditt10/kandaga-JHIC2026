import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireRole } from "@/lib/api-auth"
import { DOKUMEN_PREFIX, bacaDokumen } from "@/lib/dokumen-mitra"

/** GET → buka dokumen legalitas. Hanya BKK, admin, dan perusahaan pemiliknya. */
export async function GET(_req: NextRequest, context: { params: Promise<{ nama: string }> }) {
  const auth = await requireRole(["bkk", "admin", "company"])
  if (auth.error) return auth.error

  const { nama } = await context.params
  const pemilik = await prisma.company.findFirst({
    where: {
      documentUrl: DOKUMEN_PREFIX + nama,
      ...(auth.role === "company" ? { userId: auth.userId } : {}),
    },
    select: { userId: true },
  })
  const dokumen = pemilik && (await bacaDokumen(nama))
  if (!dokumen) return NextResponse.json({ error: "Dokumen tidak ditemukan." }, { status: 404 })

  return new NextResponse(new Uint8Array(dokumen.isi), {
    headers: {
      "Content-Type": dokumen.mime,
      "Content-Disposition": "inline",
      "Content-Security-Policy": "script-src 'none'",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  })
}
