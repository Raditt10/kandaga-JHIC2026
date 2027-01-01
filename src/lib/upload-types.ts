/**
 * Tipe berkas yang boleh diunggah → ekstensi penyimpanannya.
 *
 * SVG sengaja tidak ada: SVG bisa memuat skrip yang berjalan di domain ini.
 * Ekstensi diambil dari sini, bukan dari nama berkas pengunggah, karena
 * /api/media menentukan Content-Type dari ekstensi.
 */
export const IMAGE_EXT = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
  ["image/gif", ".gif"],
  ["image/avif", ".avif"],
])

export const VIDEO_EXT = new Map([
  ["video/mp4", ".mp4"],
  ["video/webm", ".webm"],
  ["video/quicktime", ".mov"],
  ["video/x-msvideo", ".avi"],
])

/** Untuk atribut `accept` pada dokumen legalitas mitra; isinya diperiksa di server. */
export const ACCEPT_DOKUMEN = "application/pdf,image/jpeg,image/png"

/** Untuk atribut `accept` pada input gambar. */
export const ACCEPT_GAMBAR = [...IMAGE_EXT.keys()].join(",")
