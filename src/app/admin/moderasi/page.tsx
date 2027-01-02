"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import AdminLayout from "@/components/admin/AdminLayout"
import { EmptyState } from "@/components/ui/EmptyState"
import { FilterDropdown } from "@/components/ui/FilterDropdown"
import { CARD, INPUT, LINK, Loading, Notice, PageHeader, Pagination, Tabs } from "@/components/dashboard/kit"
import TabelKarya from "@/components/dashboard/TabelKarya"

/**
 * Kurasi Karya & Moderasi Galeri.
 *
 * Sebelumnya daftar karya di halaman ini berasal dari array mock
 * `projectShowcases` di lib/adminData.ts. Karena itu keputusan moderasi diambil
 * atas karya yang tidak ada di database, dan jumlah "karya" yang ditampilkan
 * tidak pernah berkurang walau admin sudah memutuskan.
 *
 * Sekarang daftar diambil dari GET /api/admin/projects (termasuk karya yang
 * belum dimoderasi), lengkap dengan tab status yang jumlahnya dihitung dari
 * database. Penyaringan dan paginasi dilakukan di server supaya halaman tetap
 * ringan ketika jumlah karya bertambah.
 */

const PAGE_SIZE = 15

type AdminProject = {
  id: string
  title: string
  summary: string
  category: string
  major: string
  majorLabel: string
  studentName: string
  studentClass: string
  advisorName: string
  submittedAt: string
  publishedAt: string | null
  status: string
  score: number | null
  reviewNotes: string | null
  coverImage: string | null
  techStack: string[]
}

type Counts = { total: number; pending: number; approved: number; revisi: number; rejected: number }

const STATUS_TABS: { key: string; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "pending", label: "Menunggu" },
  { key: "approved", label: "Disetujui" },
  { key: "revisi", label: "Perlu revisi" },
  { key: "rejected", label: "Ditolak" },
]

export default function AdminModerasiPage() {
  const [items, setItems] = useState<AdminProject[]>([])
  const [counts, setCounts] = useState<Counts | null>(null)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const [statusFilter, setStatusFilter] = useState("all")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const [page, setPage] = useState(1)

  const [state, setState] = useState<"loading" | "ready" | "error">("loading")

  // Tunda pencarian supaya tidak memanggil API pada setiap ketikan.
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(searchQuery)
      setPage(1)
    }, 350)
    return () => clearTimeout(t)
  }, [searchQuery])

  useEffect(() => {
    let cancelled = false
    setState("loading")

    const params = new URLSearchParams()
    params.set("status", statusFilter)
    params.set("page", String(page))
    params.set("pageSize", String(PAGE_SIZE))
    if (categoryFilter !== "all") params.set("type", categoryFilter)
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim())

    ;(async () => {
      try {
        const res = await fetch(`/api/admin/projects?${params.toString()}`, { cache: "no-store" })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = (await res.json()) as {
          items: AdminProject[]
          total: number
          totalPages: number
          counts: Counts
        }
        if (cancelled) return
        setItems(json.items)
        setTotal(json.total)
        setTotalPages(Math.max(1, json.totalPages))
        setCounts(json.counts)
        setState("ready")
      } catch (error) {
        if (cancelled) return
        console.error("Gagal memuat daftar karya:", error)
        setState("error")
      }
    })()

    return () => {
      cancelled = true
    }
  }, [statusFilter, categoryFilter, debouncedQuery, page])

  const resetFilters = () => {
    setSearchQuery("")
    setCategoryFilter("all")
    setStatusFilter("all")
    setPage(1)
  }

  const adaFilter = searchQuery !== "" || categoryFilter !== "all" || statusFilter !== "all"

  return (
    <AdminLayout>
      <PageHeader title="Kurasi Karya" description="Semua karya yang diunggah siswa, termasuk yang belum diputuskan." />

      <div className="space-y-5">
        <Tabs
          label="Filter status karya"
          value={statusFilter}
          onChange={(v) => {
            setStatusFilter(v)
            setPage(1)
          }}
          options={STATUS_TABS.map((t) => ({
            value: t.key,
            label: t.label,
            count: counts ? (t.key === "all" ? counts.total : counts[t.key as keyof Counts] ?? 0) : undefined,
          }))}
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
          <input
            type="search"
            aria-label="Cari karya atau siswa"
            placeholder="Cari karya atau siswa"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${INPUT} sm:max-w-sm`}
          />
          <FilterDropdown
            label="Jurusan"
            value={categoryFilter}
            onChange={(val) => {
              setCategoryFilter(val)
              setPage(1)
            }}
            options={[
              { value: "all", label: "Semua" },
              { value: "RPL", label: "RPL" },
              { value: "TKJ", label: "TKJ" },
              { value: "KA", label: "Analis Kimia" },
            ]}
          />
        </div>

        {state === "error" ? (
          <Notice tone="error">Daftar karya gagal dimuat. Muat ulang halaman untuk mencoba lagi.</Notice>
        ) : state === "loading" ? (
          <Loading />
        ) : items.length === 0 ? (
          <div className={CARD}>
            <EmptyState
              title={statusFilter === "pending" ? "Tidak ada karya yang menunggu" : "Karya tidak ditemukan"}
              description={
                statusFilter === "pending"
                  ? "Semua karya yang masuk sudah diputuskan."
                  : "Tidak ada karya yang sesuai dengan filter atau kata kunci."
              }
              action={adaFilter ? { label: "Hapus Filter", onClick: resetFilters } : undefined}
            />
          </div>
        ) : (
          <>
            <TabelKarya
              items={items}
              aksi={(p) => <Link href={`/admin/moderasi/${p.id}`} className={LINK}>Tinjau</Link>}
            />
            <Pagination page={page} totalPages={totalPages} onChange={setPage} info={`${total} karya`} />
          </>
        )}
      </div>
    </AdminLayout>
  )
}
