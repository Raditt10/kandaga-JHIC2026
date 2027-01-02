/** Label status dan tujuan permintaan minat, dari sudut pandang perusahaan. */
export const STATUS_MINAT: Record<string, { label: string; tone: "ok" | "tunggu" | "tolak" | "info" }> = {
  terkirim:    { label: "Menunggu ditinjau",           tone: "info" },
  ditinjau:    { label: "Sedang ditinjau BKK",         tone: "tunggu" },
  klarifikasi: { label: "Perlu klarifikasi dari Anda", tone: "tunggu" },
  diteruskan:  { label: "Diteruskan ke siswa",         tone: "ok" },
  ditolak:     { label: "Tidak dapat diproses",        tone: "tolak" },
}

export const TUJUAN_MINAT: Record<string, string> = {
  magang:     "Magang / PKL",
  kerja:      "Rekrutmen Kerja",
  kolaborasi: "Kolaborasi Proyek",
}
