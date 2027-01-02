"use client"

import React, { useEffect, useId, useRef } from "react"
import Link from "next/link"
import IkonKembali from "@/components/ui/IkonKembali"

/**
 * Komponen dasar semua halaman dashboard.
 *
 * Aturannya: hierarki dibangun dari tipografi, jarak, dan garis tipis, bukan dari ikon,
 * bayangan, atau kotak di dalam kotak. Ikon hanya untuk tombol yang memang tanpa teks.
 * Satu halaman punya paling banyak satu tombol utama.
 */

const BTN =
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"

export const BTN_PRIMARY = `${BTN} bg-primary text-white hover:bg-primary-dark`
export const BTN_SECONDARY = `${BTN} border border-ink-150 bg-white text-ink-700 hover:bg-ink-100`
export const BTN_DANGER = `${BTN} border border-ink-150 bg-white text-rose-600 dark:text-rose-400 hover:bg-rose-500/10`
// Area ketuknya lebih tinggi dari teksnya, tanpa menggeser baris di sekitarnya.
const TAUTAN = "-my-2 inline-block whitespace-nowrap py-2 text-sm font-semibold hover:underline cursor-pointer"
export const LINK = `${TAUTAN} text-primary`
export const LINK_NETRAL = `${TAUTAN} text-ink-600`
export const LINK_BAHAYA = `${TAUTAN} text-rose-600`

export const INPUT =
  "w-full rounded-lg border border-ink-150 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-600 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:bg-ink-100 disabled:text-ink-600 transition"
export const LABEL = "mb-1.5 block text-sm font-medium text-ink"

export const CARD = "rounded-xl border border-ink-150 bg-white"
/** Judul bagian di dalam halaman. */
export const H2 = "font-heading text-base font-semibold text-ink"

export const TABLE = "w-full text-left text-sm"
export const TH = "border-b border-ink-150 px-4 py-3 text-xs font-medium text-ink-600 first:pl-5 last:pr-5 max-sm:first:pr-2 max-sm:last:pl-2"
export const TD = "px-4 py-3.5 align-top text-ink-700 first:pl-5 last:pr-5 max-sm:first:pr-2 max-sm:last:pl-2 max-sm:[overflow-wrap:anywhere]"

export function PageHeader({
  title,
  description,
  back,
  actions,
}: {
  title: string
  description?: React.ReactNode
  /** Untuk halaman turunan: tautan kembali ke daftar asalnya. */
  back?: { href: string; label: string }
  actions?: React.ReactNode
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="-mt-2 mb-1 inline-flex items-center gap-1.5 py-2 text-sm font-medium text-ink-600 transition-colors hover:text-ink">
            <IkonKembali className="-ml-[3px] h-[18px] w-[18px]" />
            {back.label}
          </Link>
        )}
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-ink text-balance">{title}</h1>
        {description && <p className="mt-1 max-w-[65ch] text-sm text-ink-600">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

export type Stat = { label: string; value: React.ReactNode; note?: string; href?: string; onSelect?: () => void }

/** Deret angka ringkas. `href`/`onSelect` membuat angkanya bisa dibuka. */
export function StatStrip({ items }: { items: Stat[] }) {
  return (
    <dl className={`${CARD} grid grid-cols-2 gap-px overflow-hidden bg-ink-150 sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none`}>
      {items.map((s) => {
        const isi = (
          <>
            <dt className="text-sm text-ink-600">{s.label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-ink">{s.value}</dd>
            {s.note && <dd className="mt-0.5 text-xs text-ink-600">{s.note}</dd>}
          </>
        )
        const kelas = "block h-full w-full bg-white px-5 py-4 text-left"
        const aktif = `${kelas} transition-colors hover:bg-ink-100 cursor-pointer`
        return (
          <div key={s.label} className="bg-white max-sm:last:odd:col-span-2">
            {s.href ? (
              <Link href={s.href} className={aktif}>{isi}</Link>
            ) : s.onSelect ? (
              <button type="button" onClick={s.onSelect} className={aktif}>{isi}</button>
            ) : (
              <div className={kelas}>{isi}</div>
            )}
          </div>
        )
      })}
    </dl>
  )
}

const TITIK = {
  ok: "bg-emerald-500",
  tunggu: "bg-amber-500",
  tolak: "bg-rose-500",
  info: "bg-sky-500",
  netral: "bg-ink-300",
}

/** Status sebagai titik warna + teks. Warnanya tidak pernah menjadi satu-satunya penanda. */
export function Status({ tone, children }: { tone: keyof typeof TITIK; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 align-top text-sm text-ink-700">
      <span className={`h-2 w-2 shrink-0 rounded-full ${TITIK[tone]}`} aria-hidden="true" />
      {children}
    </span>
  )
}

/** Pilihan tab/filter: garis bawah, jumlah sebagai teks biasa. */
export function Tabs<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string; count?: number }[]
  label: string
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-6 overflow-x-auto border-b border-ink-150">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 text-sm font-medium transition-colors cursor-pointer ${
            value === o.value ? "border-primary text-ink" : "border-transparent text-ink-600 hover:text-ink"
          }`}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1.5 tabular-nums text-ink-600">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

/** Peringatan atau pesan hasil aksi di dalam halaman. */
export function Notice({ tone, children }: { tone: "error" | "ok" | "info"; children: React.ReactNode }) {
  const warna = { error: "border-l-rose-500", ok: "border-l-emerald-500", info: "border-l-amber-500" }[tone]
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-lg border border-l-4 border-ink-150 bg-white px-4 py-3 text-sm text-ink-700 ${warna}`}
    >
      {children}
    </div>
  )
}

/** Pasangan label–nilai untuk halaman detail. */
export function DataList({ items }: { items: [label: string, value: React.ReactNode][] }) {
  return (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs text-ink-600">{label}</dt>
          <dd className="mt-0.5 break-words text-sm text-ink">{value || "—"}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Email di tabel: kalau kolomnya sempit, patahnya setelah "@", bukan di tengah kata. */
export function Surel({ children }: { children: string }) {
  const i = children.indexOf("@") + 1
  return (
    <p className="[overflow-wrap:anywhere] text-ink-600">
      {children.slice(0, i)}
      <wbr />
      {children.slice(i)}
    </p>
  )
}

/** Kutipan pesan atau catatan: garis tepi, bukan kotak berwarna. */
export function Quote({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-l-2 border-ink-150 pl-4">
      <p className="text-xs text-ink-600">{label}</p>
      <p className="mt-0.5 max-w-[65ch] whitespace-pre-wrap break-words text-sm text-ink">{children}</p>
    </div>
  )
}

export function Loading({ label = "Memuat data" }: { label?: string }) {
  return <p role="status" className="py-16 text-center text-sm text-ink-600">{label}&hellip;</p>
}

/** Dialog bawaan browser: fokus terkurung di dalamnya dan Escape menutup tanpa kode tambahan. */
export function Modal({
  title,
  onClose,
  footer,
  children,
}: {
  title: string
  onClose: () => void
  footer: React.ReactNode
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
    // Fokus awal bisa jatuh di tombol paling bawah; isinya tetap harus terlihat dari atas.
    ref.current?.firstElementChild?.scrollTo(0, 0)
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      data-lenis-prevent="true"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-xl border border-ink-150 bg-white p-0 text-ink shadow-xl backdrop:bg-black/50"
    >
      {/* Di layar pendek seluruh dialog yang digulir, supaya deretan tombol tidak menghabiskan ruang isinya. */}
      <div className="flex max-h-[85dvh] flex-col [@media(max-height:600px)]:block [@media(max-height:600px)]:overflow-y-auto">
        <h2 id={id} className="border-b border-ink-150 px-6 py-4 font-heading text-lg font-semibold">{title}</h2>
        <div className="space-y-5 overflow-y-auto px-6 py-5 outline-none">{children}</div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-ink-150 px-6 py-4">{footer}</div>
      </div>
    </dialog>
  )
}

export function Pagination({
  page,
  totalPages,
  onChange,
  info,
}: {
  page: number
  totalPages: number
  onChange: (page: number) => void
  info?: string
}) {
  if (totalPages <= 1) return null
  return (
    <nav aria-label="Halaman" className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm tabular-nums text-ink-600">
        Halaman {page} dari {totalPages}{info && `, ${info}`}
      </p>
      <div className="flex gap-2">
        <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} className={BTN_SECONDARY}>
          Sebelumnya
        </button>
        <button type="button" disabled={page >= totalPages} onClick={() => onChange(page + 1)} className={BTN_SECONDARY}>
          Berikutnya
        </button>
      </div>
    </nav>
  )
}

/** Satu baris formulir atau pengaturan: penjelasan di kiri, kendalinya di kanan. */
export function Bagian({ judul, keterangan, children }: { judul: string; keterangan: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 p-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div>
        <h2 className={H2}>{judul}</h2>
        <p className="mt-1 text-sm text-ink-600">{keterangan}</p>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  )
}
