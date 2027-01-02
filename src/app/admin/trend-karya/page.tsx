"use client"

import React, { useEffect, useState } from "react"
import AdminLayout from "@/components/admin/AdminLayout"
import {
  CARD, H2, Loading, Notice, PageHeader, StatStrip, TABLE, TD, TH,
} from "@/components/dashboard/kit"
import { StatusKarya } from "@/components/dashboard/TabelKarya"

/**
 * Analitik Tren Karya.
 *
 * Sebelumnya halaman ini berisi angka yang ditulis langsung di komponen
 * ("142", "+24.5%", "1.240", "48%", "+133% 6 bln") dan daftar "Topik Teknologi
 * Populer" serta karya terpopuler dari array mock di lib/adminData.ts.
 *
 * Sekarang seluruh angka dihitung dari database lewat GET /api/admin/trends.
 * Yang sengaja TIDAK ditampilkan karena memang tidak ada datanya:
 *   - "Topik Teknologi Populer" per jurusan: endpoint tren tidak mengumpulkan
 *     data tools per jurusan, jadi bagian itu diganti rincian terkurasi/belum.
 *   - Like/apresiasi: skema tidak menyimpan like sama sekali (kolom `stars` pada
 *     projects hanya catatan bintang, bukan jumlah like), jadi diganti jumlah
 *     tayangan yang memang tercatat di `viewCount`.
 */

const MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
]

function formatMonth(value: string): string {
  const [y, m] = value.split("-")
  const idx = Number.parseInt(m, 10) - 1
  if (Number.isNaN(idx) || idx < 0 || idx > 11) return value
  return `${MONTHS_ID[idx]} ${y.slice(2)}`
}

type Trends = {
  totals: {
    projects: number
    approved: number
    pending: number
    views: number
    averageScore: number | null
    scoredCount: number
    approvalRate: number
  }
  byMajor: { code: string; label: string; total: number; approved: number }[]
  byYear: { year: number; total: number }[]
  byStatus: { status: string; count: number }[]
  monthly: { month: string; total: number }[]
  topViewed: {
    id: string
    title: string
    viewCount: number
    stars: number
    category: string
    status: string
    score: number | null
  }[]
}

export default function AdminTrendKaryaPage() {
  const [data, setData] = useState<Trends | null>(null)
  const [state, setState] = useState<"loading" | "ready" | "error">("loading")

  useEffect(() => {
    let cancelled = false

    ;(async () => {
      try {
        const res = await fetch("/api/admin/trends", { cache: "no-store" })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = (await res.json()) as Trends
        if (cancelled) return
        setData(json)
        setState("ready")
      } catch (error) {
        if (cancelled) return
        console.error("Gagal memuat analitik tren:", error)
        setState("error")
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  const totals = data?.totals
  const byMajor = data?.byMajor ?? []
  const monthly = data?.monthly ?? []
  const topViewed = data?.topViewed ?? []

  const monthlyMax = Math.max(1, ...monthly.map((m) => m.total))
  const persen = (bagian: number, total: number) => (total > 0 ? Math.round((bagian / total) * 100) : 0)

  return (
    <AdminLayout>
      <PageHeader
        title="Trend Karya"
        description="Jumlah unggahan, hasil kurasi, dan tayangan karya di galeri publik."
      />

      {state === "loading" && <Loading />}
      {state === "error" && (
        <Notice tone="error">Analitik gagal dimuat. Muat ulang halaman untuk mencoba lagi.</Notice>
      )}

      {totals && (
        <>
          <StatStrip
            items={[
              { label: "Karya diunggah", value: totals.projects },
              { label: "Disetujui", value: totals.approved, note: `${totals.approvalRate}% dari unggahan` },
              { label: "Menunggu kurasi", value: totals.pending, href: "/admin/moderasi" },
              { label: "Total tayangan", value: totals.views.toLocaleString("id-ID") },
            ]}
          />

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <section className={CARD}>
              <h2 className={`${H2} border-b border-ink-150 px-5 py-4`}>Karya per jurusan</h2>
              {byMajor.length === 0 ? (
                <p className="px-5 py-8 text-sm text-ink-600">Belum ada karya yang diunggah.</p>
              ) : (
                <table className={TABLE}>
                  <thead>
                    <tr>
                      <th className={TH}>Jurusan</th>
                      <th className={`${TH} text-right`}>Diunggah</th>
                      <th className={`${TH} text-right`}>Disetujui</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-150">
                    {byMajor.map((j) => (
                      <tr key={j.code}>
                        <td className={`${TD} font-medium text-ink`}>{j.label}</td>
                        <td className={`${TD} text-right tabular-nums`}>{j.total}</td>
                        <td className={`${TD} whitespace-nowrap text-right tabular-nums`}>
                          {j.approved} <span className="text-ink-600">({persen(j.approved, j.total)}%)</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            <section className={CARD}>
              <h2 className={`${H2} border-b border-ink-150 px-5 py-4`}>Unggahan per bulan</h2>
              {monthly.length === 0 ? (
                <p className="px-5 py-8 text-sm text-ink-600">Belum ada data bulanan.</p>
              ) : (
                <dl className="space-y-3 px-5 py-5 text-sm">
                  {monthly.map((d) => (
                    <div key={d.month} className="grid grid-cols-[4rem_1fr_2.5rem] items-center gap-3">
                      <dt className="text-ink-600">{formatMonth(d.month)}</dt>
                      <dd className="contents">
                        <span className="h-2 rounded-sm bg-primary" style={{ width: `${(d.total / monthlyMax) * 100}%` }} />
                        <span className="text-right tabular-nums text-ink">{d.total}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          </div>

          <section className="space-y-4">
            <h2 className={H2}>Paling banyak dilihat</h2>
            <div className={`${CARD} overflow-x-auto`}>
              {topViewed.length === 0 ? (
                <p className="px-5 py-8 text-sm text-ink-600">Belum ada tayangan yang tercatat.</p>
              ) : (
                <table className={TABLE}>
                  <thead>
                    <tr>
                      <th className={TH}>Karya</th>
                      <th className={`${TH} hidden md:table-cell`}>Jurusan</th>
                      <th className={`${TH} hidden sm:table-cell`}>Status</th>
                      <th className={`${TH} text-right`}>Tayangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-150">
                    {topViewed.map((p) => (
                      <tr key={p.id}>
                        <td className={`${TD} font-medium text-ink`}>{p.title}</td>
                        <td className={`${TD} hidden md:table-cell`}>{p.category}</td>
                        <td className={`${TD} hidden sm:table-cell`}><StatusKarya status={p.status} /></td>
                        <td className={`${TD} text-right tabular-nums`}>{p.viewCount.toLocaleString("id-ID")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </>
      )}
    </AdminLayout>
  )
}
