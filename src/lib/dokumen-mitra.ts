/**
 * Dokumen legalitas mitra (NIB, NPWP, SK). Disimpan di luar `public/` karena isinya
 * sensitif; hanya bisa dibuka lewat /api/mitra/dokumen yang memeriksa hak akses.
 */
import { randomUUID } from "crypto"
import { mkdir, readFile, unlink, writeFile } from "fs/promises"
import path from "path"

const DIR = path.join(process.cwd(), "storage", "dokumen-mitra")
const MAX_BYTE = 5 * 1024 * 1024
export const DOKUMEN_PREFIX = "/api/mitra/dokumen/"
const NAMA_SAH = /^[0-9a-f-]{36}\.(pdf|jpg|png)$/

const TIPE = [
  { ext: "pdf", mime: "application/pdf", awalan: Buffer.from("%PDF-") },
  { ext: "jpg", mime: "image/jpeg", awalan: Buffer.from([0xff, 0xd8, 0xff]) },
  { ext: "png", mime: "image/png", awalan: Buffer.from([0x89, 0x50, 0x4e, 0x47]) },
]

/** Jenis berkas ditentukan dari isinya, bukan dari nama atau tipe yang dikirim browser. */
export async function simpanDokumen(file: File): Promise<{ url: string } | { error: string }> {
  if (file.size > MAX_BYTE) return { error: "Ukuran dokumen maksimal 5 MB." }
  const isi = Buffer.from(await file.arrayBuffer())
  const tipe = TIPE.find((t) => isi.subarray(0, t.awalan.length).equals(t.awalan))
  if (!tipe) return { error: "Dokumen harus berupa PDF, JPG, atau PNG." }

  const nama = `${randomUUID()}.${tipe.ext}`
  await mkdir(DIR, { recursive: true })
  await writeFile(path.join(DIR, nama), isi)
  return { url: DOKUMEN_PREFIX + nama }
}

export async function bacaDokumen(nama: string): Promise<{ isi: Buffer; mime: string } | null> {
  const ext = NAMA_SAH.exec(nama)?.[1]
  const tipe = TIPE.find((t) => t.ext === ext)
  if (!tipe) return null
  const isi = await readFile(path.join(DIR, nama)).catch(() => null)
  return isi && { isi, mime: tipe.mime }
}

/** Tautan luar dari data lama dibiarkan; hanya berkas milik folder ini yang dihapus. */
export async function hapusDokumen(url: string | null): Promise<void> {
  const nama = url?.startsWith(DOKUMEN_PREFIX) ? url.slice(DOKUMEN_PREFIX.length) : ""
  if (!NAMA_SAH.test(nama)) return
  await unlink(path.join(DIR, nama)).catch((e) => console.warn("[hapusDokumen]", e))
}
