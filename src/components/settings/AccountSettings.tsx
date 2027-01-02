"use client"

/**
 * AccountSettings — pengaturan akun yang dipakai bersama oleh dashboard
 * Siswa, Guru, Perusahaan, dan BKK.
 *
 * Backend: GET/PATCH /api/akun (src/app/api/akun/route.ts)
 */

import React, { useEffect, useState } from "react"
import { signIn } from "next-auth/react"
import {
  Bagian, BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, CARD, INPUT, LABEL, Loading, Notice, PageHeader,
} from "@/components/dashboard/kit"
import { THEME_OPTIONS, getStoredTheme, setThemeMode, type ThemeMode } from "@/lib/theme"

/** Kunci localStorage untuk preferensi notifikasi perangkat. */
const NOTIF_STORAGE_KEY = "kandaga_notif_device"

/** Hasil penautan Google, dikirim lewat `?google=` setelah kembali dari Google. */
const HASIL_GOOGLE: Record<string, { ok: boolean; text: string }> = {
  ok: { ok: true, text: "Akun Google berhasil ditautkan. Anda kini bisa masuk dengan tombol Google." },
  dipakai: { ok: false, text: "Akun Google itu sudah dipakai pengguna Kandaga lain." },
  gagal: { ok: false, text: "Gagal menautkan akun Google. Silakan coba lagi." },
}

type Akun = {
  id: string
  nama: string
  email: string
  googleEmail: string | null
  role: string
  status: string
  bergabung: string | null
}

export default function AccountSettings() {
  const [akun, setAkun] = useState<Akun | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  // Form Tautan Akun Google
  const [simpanGoogle, setSimpanGoogle] = useState(false)
  const [pesanGoogle, setPesanGoogle] = useState<{ ok: boolean; text: string } | null>(null)

  // Form kata sandi
  const [passwordLama, setPasswordLama] = useState("")
  const [passwordBaru, setPasswordBaru] = useState("")
  const [konfirmasi, setKonfirmasi] = useState("")
  const [simpanPassword, setSimpanPassword] = useState(false)
  const [pesanPassword, setPesanPassword] = useState<{ ok: boolean; text: string } | null>(null)

  // Tema tampilan (terang / gelap / ikut sistem)
  const [themeMode, setThemeModeState] = useState<ThemeMode>("light")

  // Notifikasi perangkat
  const [notifSupported, setNotifSupported] = useState(true)
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | "unsupported">(
    "default"
  )
  const [notifOn, setNotifOn] = useState(false)
  const [notifBusy, setNotifBusy] = useState(false)
  const [pesanNotif, setPesanNotif] = useState<{ ok: boolean; text: string } | null>(null)

  // Sinkronkan kontrol dengan keadaan sebenarnya di perangkat.
  useEffect(() => {
    setThemeModeState(getStoredTheme())

    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifSupported(false)
      setNotifPermission("unsupported")
      return
    }

    const izin = Notification.permission
    setNotifPermission(izin)

    let tersimpan = false
    try {
      tersimpan = window.localStorage.getItem(NOTIF_STORAGE_KEY) === "1"
    } catch {
      tersimpan = false
    }
    // Saklar hanya menyala bila preferensi tersimpan DAN izin browser masih ada.
    setNotifOn(tersimpan && izin === "granted")
  }, [])

  const ubahTema = (mode: ThemeMode) => {
    setThemeMode(mode)
    setThemeModeState(mode)
  }

  const alihkanNotif = async () => {
    if (notifBusy) return
    setPesanNotif(null)

    // ── Mematikan notifikasi ──
    if (notifOn) {
      setNotifOn(false)
      try {
        window.localStorage.setItem(NOTIF_STORAGE_KEY, "0")
      } catch {}
      setPesanNotif({
        ok: true,
        text: "Notifikasi perangkat dimatikan. Anda tidak akan menerima pemberitahuan di perangkat ini.",
      })
      return
    }

    // ── Menyalakan notifikasi ──
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPesanNotif({
        ok: false,
        text: "Browser ini tidak mendukung notifikasi perangkat.",
      })
      return
    }

    setNotifBusy(true)
    try {
      let izin = Notification.permission
      if (izin === "default") {
        izin = await Notification.requestPermission()
      }
      setNotifPermission(izin)

      if (izin !== "granted") {
        setNotifOn(false)
        try {
          window.localStorage.setItem(NOTIF_STORAGE_KEY, "0")
        } catch {}
        setPesanNotif({
          ok: false,
          text:
            izin === "denied"
              ? "Izin notifikasi diblokir. Buka pengaturan situs di browser Anda, izinkan notifikasi untuk Kandaga, lalu coba lagi."
              : "Izin notifikasi belum diberikan, jadi notifikasi perangkat masih nonaktif.",
        })
        return
      }

      setNotifOn(true)
      try {
        window.localStorage.setItem(NOTIF_STORAGE_KEY, "1")
      } catch {}

      /*
       * Kirim satu notifikasi uji sebagai bukti nyata bahwa izin bekerja.
       * Di sebagian browser (umumnya Android), konstruktor Notification
       * dilarang dan wajib lewat service worker. Kalau itu terjadi, jangan
       * mengaku sudah terkirim — beri tahu apa adanya.
       */
      let ujiTerkirim = false
      try {
        new Notification("Kandaga — notifikasi aktif", {
          body: "Mulai sekarang pemberitahuan penting akan muncul di perangkat ini.",
          icon: "/logo.png",
          tag: "kandaga-notif-uji",
        })
        ujiTerkirim = true
      } catch {
        ujiTerkirim = false
      }

      setPesanNotif({
        ok: true,
        text: ujiTerkirim
          ? "Notifikasi perangkat diaktifkan. Satu notifikasi uji baru saja dikirim — cek pojok layar Anda."
          : "Notifikasi perangkat diaktifkan. Browser ini tidak mengizinkan notifikasi uji langsung, tetapi izin sudah tersimpan.",
      })
    } finally {
      setNotifBusy(false)
    }
  }

  const muat = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const res = await fetch("/api/akun", { cache: "no-store" })
      const data = await res.json()
      if (!res.ok) {
        setLoadError(data.error || "Gagal memuat data akun.")
      } else {
        setAkun(data.akun)
      }
    } catch {
      setLoadError("Terjadi kesalahan koneksi saat memuat data akun.")
    }
    setLoading(false)
  }

  useEffect(() => {
    muat()
    const url = new URL(window.location.href)
    const hasil = HASIL_GOOGLE[url.searchParams.get("google") ?? ""]
    if (hasil) {
      setPesanGoogle(hasil)
      url.searchParams.delete("google")
      window.history.replaceState(null, "", url)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const kirim = async (body: Record<string, unknown>) => {
    const res = await fetch("/api/akun", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    return { ok: res.ok, data }
  }

  const tautkanGoogle = async () => {
    setPesanGoogle(null)
    setSimpanGoogle(true)
    const { ok, data } = await kirim({ linkGoogle: true })
    if (!ok) {
      setSimpanGoogle(false)
      setPesanGoogle({ ok: false, text: data.error || "Gagal menautkan akun Google." })
      return
    }
    await signIn("google", undefined, { prompt: "select_account" })
  }

  const putuskanGoogle = async () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        "Putuskan tautan akun Google ini? Tombol Google tidak akan lagi membuka akun ini, kecuali alamatnya sama dengan email akun Anda."
      )
    ) {
      return
    }
    setPesanGoogle(null)
    setSimpanGoogle(true)
    const { ok, data } = await kirim({ unlinkGoogle: true })
    setSimpanGoogle(false)
    setPesanGoogle({ ok, text: ok ? data.pesan : data.error || "Gagal memutuskan tautan akun Google." })
    if (ok) muat()
  }

  const ubahPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPesanPassword(null)
    if (passwordBaru !== konfirmasi) {
      setPesanPassword({ ok: false, text: "Konfirmasi kata sandi tidak sama." })
      return
    }
    setSimpanPassword(true)
    const { ok, data } = await kirim({ passwordLama, passwordBaru })
    if (ok && akun) {
      // Mengganti kata sandi mengakhiri semua sesi, termasuk yang ini.
      await signIn("credentials", { identifier: akun.email, password: passwordBaru, redirect: false })
    }
    setSimpanPassword(false)
    setPesanPassword({
      ok,
      text: ok ? data.pesan : data.error || "Gagal mengubah kata sandi.",
    })
    if (ok) {
      setPasswordLama("")
      setPasswordBaru("")
      setKonfirmasi("")
    }
  }

  if (loading) return <Loading label="Memuat data akun" />
  if (loadError) return <Notice tone="error">{loadError}</Notice>

  const pesan = (p: { ok: boolean; text: string } | null) =>
    p && <Notice tone={p.ok ? "ok" : "error"}>{p.text}</Notice>

  return (
    <>
      <PageHeader title="Pengaturan" description="Tema tampilan, notifikasi perangkat, akun Google, dan kata sandi." />

      <div className={`${CARD} divide-y divide-ink-150`}>
        <Bagian judul="Tampilan" keterangan="Pilihan Sistem mengikuti pengaturan perangkat Anda.">
          <div
            role="radiogroup"
            aria-label="Pilihan tema tampilan"
            className="inline-flex rounded-lg border border-ink-150 p-1"
          >
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={themeMode === opt.value}
                onClick={() => ubahTema(opt.value)}
                className={`cursor-pointer rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  themeMode === opt.value ? "bg-ink-100 text-ink" : "text-ink-600 hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </Bagian>

        <Bagian
          judul="Notifikasi perangkat"
          keterangan="Izinnya diberikan oleh browser dan hanya berlaku di perangkat ini."
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-ink">{notifOn ? "Notifikasi aktif" : "Notifikasi nonaktif"}</p>
              <p className="text-sm text-ink-600">
                {!notifSupported
                  ? "Browser ini tidak mendukung notifikasi perangkat."
                  : notifPermission === "denied"
                    ? "Diblokir oleh browser. Izinkan lewat pengaturan situs di browser Anda."
                    : notifPermission === "granted"
                      ? "Izin sudah diberikan untuk Kandaga di perangkat ini."
                      : "Browser akan meminta izin saat Anda menyalakannya."}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={notifOn}
              aria-label="Notifikasi perangkat"
              disabled={notifBusy || !notifSupported || notifPermission === "denied"}
              onClick={alihkanNotif}
              className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                notifOn ? "bg-primary" : "bg-ink-300"
              }`}
            >
              <span className={`absolute top-1 h-4 w-4 rounded-full bg-[#fff] transition-all ${notifOn ? "left-6" : "left-1"}`} />
            </button>
          </div>
          {pesan(pesanNotif)}
        </Bagian>

        <Bagian
          judul="Akun Google"
          keterangan="Setelah ditautkan, Anda bisa masuk lewat tombol Google di halaman login."
        >
          {akun?.googleEmail ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="break-all text-sm font-medium text-ink">{akun.googleEmail}</p>
                <p className="text-sm text-ink-600">Tertaut</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={tautkanGoogle} disabled={simpanGoogle} className={BTN_SECONDARY}>
                  Ganti Akun
                </button>
                <button type="button" onClick={putuskanGoogle} disabled={simpanGoogle} className={BTN_DANGER}>
                  Putuskan Tautan
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-600">Belum tertaut</p>
              <button type="button" onClick={tautkanGoogle} disabled={simpanGoogle} className={BTN_SECONDARY}>
                {simpanGoogle ? "Membuka Google…" : "Tautkan Akun Google"}
              </button>
            </div>
          )}
          {pesan(pesanGoogle)}
        </Bagian>

        <Bagian
          judul="Kata sandi"
          keterangan="Minimal 8 karakter. Mengganti kata sandi mengeluarkan akun Anda dari perangkat lain."
        >
          <form onSubmit={ubahPassword} className="max-w-sm space-y-4">
            <div>
              <label htmlFor="pw-lama" className={LABEL}>Kata sandi lama</label>
              <input
                id="pw-lama"
                type="password"
                value={passwordLama}
                onChange={(e) => setPasswordLama(e.target.value)}
                className={INPUT}
                autoComplete="current-password"
              />
            </div>
            <div>
              <label htmlFor="pw-baru" className={LABEL}>Kata sandi baru</label>
              <input
                id="pw-baru"
                type="password"
                value={passwordBaru}
                onChange={(e) => setPasswordBaru(e.target.value)}
                className={INPUT}
                autoComplete="new-password"
              />
            </div>
            <div>
              <label htmlFor="pw-konfirmasi" className={LABEL}>Ulangi kata sandi baru</label>
              <input
                id="pw-konfirmasi"
                type="password"
                value={konfirmasi}
                onChange={(e) => setKonfirmasi(e.target.value)}
                className={INPUT}
                autoComplete="new-password"
              />
            </div>
            {pesan(pesanPassword)}
            <button type="submit" disabled={simpanPassword} className={BTN_PRIMARY}>
              {simpanPassword ? "Menyimpan…" : "Simpan Kata Sandi"}
            </button>
          </form>
        </Bagian>
      </div>
    </>
  )
}
