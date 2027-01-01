/**
 * Pembatas permintaan untuk endpoint publik.
 * shortcut: dihitung di memori satu proses; pindahkan ke Redis kalau servernya lebih dari satu.
 */
const WINDOW_MS = 10 * 60 * 1000
const store = new Map<string, { count: number; resetAt: number }>()

/** Mengembalikan 0 bila boleh lanjut, atau jumlah detik sampai boleh mencoba lagi. */
export function rateLimit(req: Request, nama: string, max: number): number {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  return batasi(`${nama}:${ip}`, max)
}

/** Sama seperti `rateLimit`, untuk kunci selain IP (mis. per akun). */
export function batasi(key: string, max: number): number {
  const now = Date.now()
  const entry = store.get(key)

  if (!entry || entry.resetAt <= now) {
    for (const [k, v] of store) if (v.resetAt <= now) store.delete(k)
    store.set(key, { count: 1, resetAt: now + WINDOW_MS })
    return 0
  }
  if (entry.count >= max) return Math.ceil((entry.resetAt - now) / 1000)
  entry.count += 1
  return 0
}
