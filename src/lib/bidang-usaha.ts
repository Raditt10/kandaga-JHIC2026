export const BIDANG_USAHA = [
  "Teknologi Informasi",
  "Manufaktur & Industri",
  "Kimia & Farmasi",
  "Telekomunikasi & Jaringan",
  "Pendidikan & Pelatihan",
  "Energi & Utilitas",
  "Konstruksi & Infrastruktur",
  "Lainnya",
]

/** Nilai lama yang tidak ada di daftar tetap ditampilkan supaya tidak terlihat kosong. */
export const pilihanBidang = (sekarang?: string | null) =>
  sekarang && !BIDANG_USAHA.includes(sekarang) ? [sekarang, ...BIDANG_USAHA] : BIDANG_USAHA
