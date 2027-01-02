"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import AdminLayout from "@/components/admin/AdminLayout"
import { CARD, H2, LINK, Loading, Notice, PageHeader, StatStrip } from "@/components/dashboard/kit"
import TabelKarya, { tanggalKarya } from "@/components/dashboard/TabelKarya"

/**
 * Dashboard Administrator.
 *
 * Sebelumnya seluruh angka di halaman ini ditulis langsung di dalam komponen
 * ("128", "14", "+38 Karya", "42 Industri") dan daftar karya serta mitranya
 * berasal dari array mock di lib/adminData.ts. Akibatnya dashboard tidak pernah
 * berubah walau data di database bertambah, dan tombolnya menampilkan informasi
 * yang tidak sesuai kenyataan.
 *
 * Sekarang semua angka diambil dari GET /api/admin/stats yang menghitungnya
 * langsung dari database. Selama memuat ditampilkan "—", dan bila gagal
 * ditampilkan pesan error — tidak ada lagi angka karangan sebagai pengganti.
 *
 * CATATAN soal bagian "Mitra Industri": kartu mock sebelumnya menampilkan
 * "Kuota Pengajuan PKL" dan "Posisi Dibuka". Kedua data itu TIDAK ADA di skema
 * database (model Company hanya punya nama, bidang, status verifikasi, dan
 * tanggal verifikasi), jadi bagian itu diganti dengan data yang benar-benar
 * tersedia. Menampilkan kuota & posisi memerlukan penambahan field baru di
 * skema — itu keputusan produk, bukan sesuatu yang boleh dikarang.
 */

type RecentProject = {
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

type RecentPartner = {
  id: string
  name: string
  field: string | null
  verifiedAt: string | null
}

type AdminStats = {
  projects: { total: number; pending: number; approved: number; revisi: number; rejected: number }
  users: { total: number; student: number; teacher: number; company: number; bkk: number; admin: number }
  companies: { total: number; pending: number; disetujui: number; ditolak: number }
  contacts: Record<string, number>
  totalViews: number
  averageScore: number | null
  majors: { id: string; code: string; label: string; students: number; teachers: number; projects: number }[]
  recentProjects: RecentProject[]
  recentPartners: RecentPartner[]
}

type LoadState = "loading" | "ready" | "error"

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [state, setState] = useState<LoadState>("loading")

  useEffect(() => {
    let cancelled = false

    ;(async () => {
      try {
        const res = await fetch("/api/admin/stats", { cache: "no-store" })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = (await res.json()) as AdminStats
        if (cancelled) return
        setStats(data)
        setState("ready")
      } catch (error) {
        if (cancelled) return
        console.error("Gagal memuat statistik admin:", error)
        setState("error")
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <AdminLayout>
      <PageHeader title="Dashboard" description="Ringkasan kurasi karya, kemitraan, dan akun di Kandaga." />

      {state === "loading" && <Loading />}
      {state === "error" && (
        <Notice tone="error">Statistik gagal dimuat. Muat ulang halaman untuk mencoba lagi.</Notice>
      )}

      {stats && (
        <>
          <StatStrip
            items={[
              {
                label: "Menunggu kurasi",
                value: stats.projects.pending,
                note: `dari ${stats.projects.total} karya`,
                href: "/admin/moderasi",
              },
              { label: "Karya disetujui", value: stats.projects.approved, href: "/admin/moderasi" },
              {
                label: "Mitra disetujui",
                value: stats.companies.disetujui,
                note: stats.companies.pending > 0 ? `${stats.companies.pending} menunggu verifikasi` : undefined,
                href: "/admin/bkk",
              },
              { label: "Tayangan karya", value: stats.totalViews.toLocaleString("id-ID"), href: "/admin/trend-karya" },
              { label: "Pengguna", value: stats.users.total, href: "/admin/pengguna" },
            ]}
          />

          <section className="space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className={H2}>Karya terbaru</h2>
              <Link href="/admin/moderasi" className={LINK}>Lihat semua</Link>
            </div>
            {stats.recentProjects.length === 0 ? (
              <p className={`${CARD} px-5 py-8 text-sm text-ink-600`}>Belum ada karya yang diunggah siswa.</p>
            ) : (
              <TabelKarya
                items={stats.recentProjects.slice(0, 5)}
                aksi={(p) => <Link href={`/admin/moderasi/${p.id}`} className={LINK}>Tinjau</Link>}
              />
            )}
          </section>

          <section className="space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className={H2}>Mitra terverifikasi terbaru</h2>
              <Link href="/admin/bkk" className={LINK}>Kelola mitra</Link>
            </div>
            {stats.recentPartners.length === 0 ? (
              <p className={`${CARD} px-5 py-8 text-sm text-ink-600`}>Belum ada mitra yang terverifikasi.</p>
            ) : (
              <ul className={`${CARD} divide-y divide-ink-150`}>
                {stats.recentPartners.map((m) => (
                  <li key={m.id} className="flex items-baseline justify-between gap-4 px-5 py-3.5 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-ink">{m.name}</p>
                      <p className="text-ink-600">{m.field || "Bidang belum diisi"}</p>
                    </div>
                    <span className="shrink-0 text-ink-600">{tanggalKarya(m.verifiedAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </AdminLayout>
  )
}
