/** Batas isian formulir karya — dipakai formulir siswa dan API-nya. */
export const MAX_GAMBAR = 8 // termasuk sampul
export const MAX_TAGLINE = 160
export const MAX_BLUD_NOTES = 300

/** undefined = tidak dikirim (biarkan nilai lama), null = dikosongkan. */
const teks = (v: unknown) => (typeof v === "string" ? v.trim() || null : undefined)

/** Rapikan kolom opsional karya; `images` diawali sampul dan tanpa duplikat. */
export function bacaInputKarya(body: Record<string, unknown>) {
  const tagline = teks(body.tagline)
  const bludNotes = teks(body.bludNotes)
  const gallery = Array.isArray(body.galleryImages) ? body.galleryImages : []
  const images = Array.from(
    new Set([body.coverImage, ...gallery].filter((u): u is string => typeof u === "string" && u !== ""))
  )

  let error: string | null = null
  if (images.length > MAX_GAMBAR) error = `Maksimal ${MAX_GAMBAR} gambar per karya, termasuk sampul.`
  else if (tagline && tagline.length > MAX_TAGLINE) error = `Tagline maksimal ${MAX_TAGLINE} karakter.`
  else if (bludNotes && bludNotes.length > MAX_BLUD_NOTES)
    error = `Catatan kesiapan produksi maksimal ${MAX_BLUD_NOTES} karakter.`

  return { error, tagline, bludNotes, images }
}
