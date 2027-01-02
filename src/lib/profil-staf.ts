/** Profil guru, BKK, dan admin: disimpan di tabel users. Profil siswa ada di tabel students. */

import prisma from "@/lib/prisma"
import { isCustomAvatar } from "@/lib/avatar"
import { getCache } from "@/lib/redis"

const ALAMAT_SEKOLAH = "Jl. Soekarno-Hatta No. 584, Sekejati, Buahbatu, Kota Bandung, Jawa Barat 40286"

export const KOLOM_STAF = { phone: true, address: true, bio: true, photoUrl: true, staffId: true } as const

type Staf = { id: string } & Record<keyof typeof KOLOM_STAF, string | null>

export async function bacaProfilStaf(user: Staf) {
  // Profil dulu hanya ada di cache. Dibaca sebagai cadangan sampai pengguna menyimpan ulang;
  // kolom yang sengaja dikosongkan berisi "" sehingga tidak kembali ke nilai lama.
  const lama = (await getCache<Record<string, string>>(`cache:user:profile:${user.id}`)) ?? {}
  const foto = user.photoUrl ?? (await getCache<string>(`cache:user:avatar:${user.id}`)) ?? lama.photoUrl
  return {
    phone: user.phone ?? lama.phone ?? "",
    address: (user.address ?? lama.address) || ALAMAT_SEKOLAH,
    bio: user.bio ?? lama.bio ?? "",
    staffId: user.staffId ?? lama.adminId ?? lama.nip ?? "",
    photoUrl: isCustomAvatar(foto) ? foto : null,
  }
}

/** `staffId` diberikan terpisah karena nama kolomnya di formulir berbeda (NIP BKK, ID petugas admin). */
export async function simpanProfilStaf(userId: string, body: Record<string, unknown>, staffId?: unknown) {
  const teks = (v: unknown) => (typeof v === "string" ? v.trim() : undefined)
  const nama = teks(body.fullName) || `${teks(body.firstName) ?? ""} ${teks(body.lastName) ?? ""}`.trim()
  const photoUrl = teks(body.photoUrl)

  await prisma.users.update({
    where: { id: userId },
    data: {
      ...(nama.length >= 3 ? { name: nama } : {}),
      phone: teks(body.phone),
      address: teks(body.address),
      bio: teks(body.bio),
      staffId: teks(staffId),
      photoUrl,
    },
  })

  if (photoUrl) {
    const io = (globalThis as unknown as { io?: { emit: (event: string, data: unknown) => void } }).io
    io?.emit("avatar_updated", { userId, photoUrl, timestamp: Date.now() })
  }
  return photoUrl
}
