/**
 * Tautan bertanda tangan untuk reset kata sandi dan verifikasi email.
 *
 * Tidak disimpan di database: hash kata sandi ikut ditandatangani, jadi tautan
 * otomatis mati begitu kata sandinya berubah (sekali pakai untuk reset).
 */
import { createHmac, timingSafeEqual } from "crypto"
import { after } from "next/server"
import prisma from "@/lib/prisma"
import { kirimEmail } from "@/lib/email"

type Tujuan = "reset" | "verifikasi"
type Penerima = { id: string; email: string; passwordHash: string }

const UMUR_DETIK = { reset: 60 * 60, verifikasi: 3 * 24 * 60 * 60 }
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

function tandaTangan(tujuan: Tujuan, user: Penerima, exp: number): string {
  const secret = process.env.NEXTAUTH_SECRET
  if (!secret) throw new Error("NEXTAUTH_SECRET belum diisi.")
  return createHmac("sha256", secret)
    .update(JSON.stringify([tujuan, user.id, exp, user.email, user.passwordHash]))
    .digest("base64url")
}

function buatTautan(tujuan: Tujuan, user: Penerima): string {
  const exp = Math.floor(Date.now() / 1000) + UMUR_DETIK[tujuan]
  const halaman = tujuan === "reset" ? "reset-sandi" : "verifikasi"
  // Dari konfigurasi, bukan header Host yang bisa dipalsukan pengirim permintaan.
  return `${process.env.NEXTAUTH_URL}/auth/${halaman}?token=${user.id}.${exp}.${tandaTangan(tujuan, user, exp)}`
}

/** Mengembalikan pemilik tautan, atau null bila tidak sah, kedaluwarsa, atau sudah dipakai. */
export async function bacaToken(tujuan: Tujuan, token: unknown) {
  const [id, exp, ttd, sisa] = typeof token === "string" ? token.split(".") : []
  if (!id || !ttd || sisa !== undefined || !UUID.test(id)) return null
  if (!(Number(exp) > Date.now() / 1000)) return null

  const user = await prisma.users.findUnique({
    where: { id },
    select: { id: true, email: true, passwordHash: true, status: true },
  })
  if (!user || user.status !== "aktif") return null

  const benar = Buffer.from(tandaTangan(tujuan, user, Number(exp)))
  const diterima = Buffer.from(ttd)
  return benar.length === diterima.length && timingSafeEqual(benar, diterima) ? user : null
}

// Email dikirim setelah respons supaya lamanya respons tidak membocorkan
// apakah sebuah alamat terdaftar.
export function kirimTautanReset(user: Penerima): void {
  const tautan = buatTautan("reset", user)
  after(() =>
    kirimEmail(
      user.email,
      "Atur ulang kata sandi Kandaga",
      `Ada permintaan untuk mengatur ulang kata sandi akun Kandaga Anda.\n\nBuka tautan ini untuk membuat kata sandi baru (berlaku 1 jam dan hanya sekali pakai):\n${tautan}\n\nJika Anda tidak memintanya, abaikan email ini. Kata sandi Anda tidak berubah.\n`
    )
  )
}

export function kirimTautanVerifikasi(user: Penerima): void {
  const tautan = buatTautan("verifikasi", user)
  after(() =>
    kirimEmail(
      user.email,
      "Verifikasi email akun Kandaga",
      `Alamat ini dipakai untuk mendaftar di Kandaga.\n\nBuka tautan ini untuk mengaktifkan akun (berlaku 3 hari):\n${tautan}\n\nJika Anda tidak mendaftar, abaikan email ini.\n`
    )
  )
}
