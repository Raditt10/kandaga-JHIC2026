/** Permintaan simpan untuk keempat halaman profil. Melempar Error berisi pesan yang siap ditampilkan. */

async function kirim(url: string, init: RequestInit, gagal: string) {
  const res = await fetch(url, init).catch(() => {
    throw new Error("Koneksi terputus. Perubahan belum tersimpan.")
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || gagal)
  return data
}

export function simpanProfil(api: string, body: Record<string, unknown>) {
  return kirim(
    api,
    { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
    "Gagal menyimpan perubahan profil."
  )
}

/** Mengunggah foto lalu menyimpannya ke profil; mengembalikan URL foto baru. */
export async function simpanFotoProfil(api: string, file: File): Promise<string> {
  const body = new FormData()
  body.append("file", file)
  const { url } = await kirim("/api/upload", { method: "POST", body }, "Gagal mengunggah foto.")
  await simpanProfil(api, { photoUrl: url })
  return url
}
