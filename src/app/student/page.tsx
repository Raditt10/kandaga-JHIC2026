"use client"

import React, { useEffect, useState, Suspense } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import DashboardLayout, { DashboardTab } from "@/components/DashboardLayout"
import AccountSettings from "@/components/settings/AccountSettings"
import StudentProfileView from "@/components/profile/StudentProfileView"
import EmptyState from "@/components/ui/EmptyState"
import {
  BTN_PRIMARY, BTN_SECONDARY, CARD, H2, INPUT, LABEL, LINK, Loading, Modal, Notice, PageHeader, Quote,
  StatStrip, Status, Tabs,
} from "@/components/dashboard/kit"
import { StatusKarya, tanggalKarya } from "@/components/dashboard/TabelKarya"
import { Briefcase, FolderGit2, LayoutDashboard } from "lucide-react"

type StudentProject = {
  id: string
  title: string
  major: string
  views: number
  status: string
  mentor: string
  submittedAt: string
  score: number | null
  coverImage: string | null
}

type ApiProject = {
  id: string
  title: string
  majorLabel?: string
  status?: string
  coverImage?: string | null
  score?: number | null
  createdAt?: string
  metrics?: { views?: number }
  advisor?: { name?: string }
}

type LowonganItem = {
  id: string
  role: string
  company: string
  majorTarget: string
  type: string
  location: string
  status: string
  statusLabel: string
  deadline: string | null
  description: string | null
  application: { status: string; bkkNotes: string | null } | null
}

type KontakItem = {
  id: string
  purpose: string
  purposeLabel: string
  message: string
  bkkNotes: string | null
  forwardedAt: string
  company: { name: string; field: string | null; email: string | null }
  project: { id: string; title: string }
}

const STATUS_LAMARAN: Record<string, { label: string; tone: "ok" | "tunggu" | "tolak" }> = {
  terkirim: { label: "Menunggu BKK", tone: "tunggu" },
  diteruskan: { label: "Diteruskan ke perusahaan", tone: "ok" },
  ditolak: { label: "Tidak diteruskan", tone: "tolak" },
}

function dariApi(p: ApiProject): StudentProject {
  return {
    id: p.id,
    title: p.title,
    major: p.majorLabel || "—",
    views: p.metrics?.views ?? 0,
    status: p.status ?? "pending",
    mentor: p.advisor?.name || "—",
    submittedAt: tanggalKarya(p.createdAt ?? null),
    score: p.score ?? null,
    coverImage: p.coverImage || null,
  }
}

const VALID_TABS = ["dashboard", "karya-saya", "magang", "profil", "pengaturan"]

const PESAN: Record<string, string> = {
  uploaded: "Karya berhasil diajukan. Guru pembimbing akan memeriksanya sebelum tayang di galeri.",
  draft: "Draf karya disimpan. Draf tidak dikirim ke guru dan tidak tampil di galeri.",
  deleted: "Karya sudah dihapus dan dipindahkan ke arsip.",
}

function StudentDashboardContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const tabParam = searchParams.get("tab") ?? ""
  const activeTab = VALID_TABS.includes(tabParam) ? tabParam : "dashboard"

  const [projects, setProjects] = useState<StudentProject[]>([])
  const [memuatKarya, setMemuatKarya] = useState(true)
  const [galatKarya, setGalatKarya] = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [pesan] = useState(
    () => PESAN[Object.keys(PESAN).find((k) => searchParams.get(k) === "true") ?? ""] ?? null
  )

  const handleTabChange = (tabId: string) => {
    window.history.replaceState(null, "", tabId === "dashboard" ? "/student" : `/student?tab=${tabId}`)
    window.scrollTo(0, 0)
  }

  // Penanda hasil aksi dibuang dari URL supaya pesannya tidak muncul lagi saat halaman dimuat ulang.
  useEffect(() => {
    if (pesan) window.history.replaceState(null, "", "/student?tab=karya-saya")
  }, [pesan])

  // ── Lowongan magang ───────────────────────────────────────────────────
  const [lowongan, setLowongan] = useState<LowonganItem[]>([])
  const [memuatLowongan, setMemuatLowongan] = useState(true)
  const [lamarId, setLamarId] = useState<string | null>(null)
  const [pesanLamaran, setPesanLamaran] = useState("")
  const [mengirimLamaran, setMengirimLamaran] = useState(false)
  const [galatLamaran, setGalatLamaran] = useState<string | null>(null)

  const bukaFormLamaran = (id: string | null) => {
    setLamarId(id)
    setPesanLamaran("")
    setGalatLamaran(null)
  }

  const kirimLamaran = async (id: string) => {
    setMengirimLamaran(true)
    setGalatLamaran(null)
    try {
      const res = await fetch("/api/student/lowongan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, message: pesanLamaran }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Gagal mengirim lamaran.")
      setLowongan((prev) =>
        prev.map((l) => (l.id === id ? { ...l, application: { status: "terkirim", bkkNotes: null } } : l))
      )
      bukaFormLamaran(null)
    } catch (err) {
      setGalatLamaran(err instanceof Error ? err.message : "Gagal mengirim lamaran.")
    } finally {
      setMengirimLamaran(false)
    }
  }

  // ── Permintaan kontak yang diteruskan BKK ke siswa ────────────────────
  const [kontak, setKontak] = useState<KontakItem[]>([])
  const [memuatKontak, setMemuatKontak] = useState(true)

  const muatKarya = async () => {
    setMemuatKarya(true)
    setGalatKarya(null)
    try {
      const res = await fetch("/api/student/projects", { cache: "no-store" })
      const data = await res.json()
      if (res.status === 401) {
        setGalatKarya(data.error || "Sesi login tidak valid. Mengalihkan ke login...")
        setTimeout(() => {
          router.push("/auth/login")
        }, 1500)
        return
      }
      if (!res.ok) {
        setGalatKarya(data.error || "Gagal memuat karya dari database.")
      } else {
        setProjects((data.projects ?? []).map(dariApi))
      }
    } catch {
      setGalatKarya("Terjadi kesalahan koneksi saat memuat karya.")
    }
    setMemuatKarya(false)
  }

  useEffect(() => {
    muatKarya()
    // sengaja hanya sekali saat halaman dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    let cancelled = false
    fetch("/api/student/lowongan")
      .then((res) => res.ok ? res.json() : Promise.reject(res.status))
      .then((data) => { if (!cancelled) setLowongan(data.postings ?? []) })
      .catch(() => { /* gagal — tampil kosong, tidak ada crash */ })
      .finally(() => { if (!cancelled) setMemuatLowongan(false) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetch("/api/student/kontak")
      .then((res) => res.ok ? res.json() : Promise.reject(res.status))
      .then((data) => { if (!cancelled) setKontak(data.requests ?? []) })
      .catch(() => { /* gagal — tampil kosong */ })
      .finally(() => { if (!cancelled) setMemuatKontak(false) })
    return () => { cancelled = true }
  }, [])

  const jumlah = (status: string) => projects.filter((p) => p.status === status).length
  const q = searchQuery.toLowerCase()
  const filteredProjects = projects.filter(
    (p) => (filterStatus === "all" || p.status === filterStatus) && p.title.toLowerCase().includes(q)
  )
  const dilamar = lowongan.find((l) => l.id === lamarId)

  const bukaKarya = (status: string) => {
    setFilterStatus(status)
    handleTabChange("karya-saya")
  }

  const studentTabs: DashboardTab[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "karya-saya", label: "Karya Saya", icon: FolderGit2 },
    { id: "magang", label: "Magang dan BKK", icon: Briefcase },
  ]

  const unggah = <Link href="/student/create-project" className={BTN_PRIMARY}>Unggah Karya</Link>
  const belumAdaKarya = (
    <div className={CARD}>
      <EmptyState
        title="Belum ada karya"
        description="Unggah tugas akhir atau proyek Anda. Setelah disetujui guru pembimbing, karya tayang di galeri."
      />
    </div>
  )

  return (
    <DashboardLayout
      roleTitle="Siswa"
      roleSlug="student"
      tabs={studentTabs}
      activeTab={activeTab}
      onTabChange={handleTabChange}
    >
      {/* ── Dashboard ── */}
      {activeTab === "dashboard" && (
        <>
          <PageHeader title="Dashboard" description="Status karya Anda dan peluang magang dari BKK." actions={unggah} />
          {galatKarya && <Notice tone="error">{galatKarya}</Notice>}
          {memuatKarya ? (
            <Loading />
          ) : (
            <>
              <StatStrip
                items={[
                  { label: "Karya diunggah", value: projects.length, onSelect: () => bukaKarya("all") },
                  { label: "Disetujui", value: jumlah("approved"), onSelect: () => bukaKarya("approved") },
                  { label: "Menunggu guru", value: jumlah("pending"), onSelect: () => bukaKarya("pending") },
                  { label: "Perlu revisi", value: jumlah("revisi"), onSelect: () => bukaKarya("revisi") },
                  {
                    label: "Kali dilihat",
                    value: projects.reduce((n, p) => n + p.views, 0).toLocaleString("id-ID"),
                  },
                ]}
              />

              <section className="space-y-4">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className={H2}>Karya terbaru</h2>
                  {projects.length > 0 && (
                    <button type="button" onClick={() => bukaKarya("all")} className={LINK}>Semua karya</button>
                  )}
                </div>
                {projects.length === 0 ? belumAdaKarya : (
                  <ul className={`${CARD} divide-y divide-ink-150`}>
                    {projects.slice(0, 4).map((p) => (
                      <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3.5 text-sm">
                        <div className="min-w-0">
                          <Link href={`/student/my-projects/${p.id}`} className="font-medium text-ink hover:text-primary hover:underline">
                            {p.title}
                          </Link>
                          <p className="text-ink-600">Diajukan {p.submittedAt}</p>
                        </div>
                        <StatusKarya status={p.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}

          {!memuatLowongan && (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className={H2}>Lowongan dari BKK</h2>
                <button type="button" onClick={() => handleTabChange("magang")} className={LINK}>Semua lowongan</button>
              </div>
              {lowongan.length === 0 ? (
                <p className={`${CARD} px-5 py-8 text-sm text-ink-600`}>BKK belum membuka lowongan magang.</p>
              ) : (
                <ul className={`${CARD} divide-y divide-ink-150`}>
                  {lowongan.slice(0, 3).map((l) => (
                    <li key={l.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-3.5 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-ink">{l.role}</p>
                        <p className="text-ink-600">{l.company}</p>
                      </div>
                      <span className="text-ink-600">{l.deadline ? `Batas ${l.deadline}` : "Tanpa batas waktu"}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      )}

      {/* ── Karya saya ── */}
      {activeTab === "karya-saya" && (
        <>
          <PageHeader title="Karya Saya" description="Semua karya yang pernah Anda unggah beserta hasil kurasinya." actions={unggah} />
          {pesan && <Notice tone="ok">{pesan}</Notice>}
          {galatKarya && <Notice tone="error">{galatKarya}</Notice>}
          {memuatKarya ? (
            <Loading />
          ) : projects.length === 0 ? belumAdaKarya : (
            <div className="space-y-5">
              <Tabs
                label="Filter status karya"
                value={filterStatus}
                onChange={setFilterStatus}
                options={[
                  { value: "all", label: "Semua", count: projects.length },
                  { value: "approved", label: "Disetujui", count: jumlah("approved") },
                  { value: "pending", label: "Menunggu", count: jumlah("pending") },
                  { value: "revisi", label: "Perlu revisi", count: jumlah("revisi") },
                  { value: "rejected", label: "Ditolak", count: jumlah("rejected") },
                  { value: "private", label: "Privat", count: jumlah("private") },
                ]}
              />
              <input
                type="search"
                aria-label="Cari judul karya"
                placeholder="Cari judul karya"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`${INPUT} sm:max-w-sm`}
              />
              {filteredProjects.length === 0 ? (
                <div className={CARD}>
                  <EmptyState
                    title="Tidak ada karya yang cocok"
                    description="Coba ubah status atau kata kunci pencarian."
                  />
                </div>
              ) : (
                <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredProjects.map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/student/my-projects/${p.id}`}
                        className={`${CARD} group flex h-full flex-col overflow-hidden transition-colors hover:border-ink-300`}
                      >
                        <div className="relative aspect-[16/10] bg-ink-100">
                          {p.coverImage ? (
                            <Image
                              src={p.coverImage}
                              alt=""
                              fill
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                              className="object-cover"
                            />
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center text-sm text-ink-600">
                              Tidak ada gambar
                            </span>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col p-5">
                          <h2 className="line-clamp-2 font-heading text-base font-semibold leading-snug text-ink group-hover:text-primary">
                            {p.title}
                          </h2>
                          <p className="mb-4 mt-1 text-sm text-ink-600">
                            Diajukan {p.submittedAt}
                            <br />
                            Pembimbing {p.mentor}
                          </p>
                          <div className="mt-auto flex items-center justify-between gap-3 text-sm">
                            <StatusKarya status={p.status} />
                            {p.score !== null && <span className="tabular-nums text-ink-700">Nilai {p.score}</span>}
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}

      {/* ── Magang dan BKK ── */}
      {activeTab === "magang" && (
        <>
          <PageHeader
            title="Magang dan BKK"
            description="Lowongan dari BKK dan perusahaan yang tertarik dengan karya Anda."
          />

          <section className="space-y-4">
            <h2 className={H2}>Lowongan</h2>
            {memuatLowongan ? (
              <Loading />
            ) : lowongan.length === 0 ? (
              <p className={`${CARD} px-5 py-8 text-sm text-ink-600`}>BKK belum membuka lowongan magang.</p>
            ) : (
              <ul className={`${CARD} divide-y divide-ink-150`}>
                {lowongan.map((m) => (
                  <li key={m.id} className="space-y-4 p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 text-sm">
                        <h3 className="font-heading text-base font-semibold text-ink">{m.role}</h3>
                        <p className="mt-0.5 text-ink-700">{[m.company, m.location].filter(Boolean).join(", ")}</p>
                        <p className="mt-0.5 text-ink-600">
                          {m.type}, untuk {m.majorTarget}. {m.deadline ? `Batas ${m.deadline}.` : "Tanpa batas waktu."}
                        </p>
                        {m.description && <p className="mt-3 max-w-[70ch] text-ink-700">{m.description}</p>}
                      </div>
                      <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
                        {m.application ? (
                          <Status tone={STATUS_LAMARAN[m.application.status]?.tone ?? "netral"}>
                            {STATUS_LAMARAN[m.application.status]?.label ?? m.application.status}
                          </Status>
                        ) : (
                          <>
                            <Status tone={m.status === "tutup" ? "netral" : m.status === "terbatas" ? "tunggu" : "ok"}>
                              {m.statusLabel}
                            </Status>
                            <button type="button" onClick={() => bukaFormLamaran(m.id)} className={BTN_SECONDARY}>
                              Lamar lewat BKK
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    {m.application?.bkkNotes && <Quote label="Catatan BKK">{m.application.bkkNotes}</Quote>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-4">
            <h2 className={H2}>Permintaan dari perusahaan</h2>
            {memuatKontak ? (
              <Loading />
            ) : kontak.length === 0 ? (
              <p className={`${CARD} px-5 py-8 text-sm text-ink-600`}>
                Belum ada. Permintaan perusahaan muncul di sini setelah diteruskan BKK.
              </p>
            ) : (
              <ul className={`${CARD} divide-y divide-ink-150`}>
                {kontak.map((k) => (
                  <li key={k.id} className="space-y-4 p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 text-sm">
                        <h3 className="font-heading text-base font-semibold text-ink">{k.company.name}</h3>
                        <p className="mt-0.5 text-ink-600">
                          {k.purposeLabel}, diteruskan {tanggalKarya(k.forwardedAt)}
                        </p>
                        <p className="mt-0.5 text-ink-700">Karya: {k.project.title}</p>
                      </div>
                      {k.company.email && (
                        <a href={`mailto:${k.company.email}`} className={`${BTN_SECONDARY} shrink-0`}>Kirim Email</a>
                      )}
                    </div>
                    <Quote label="Pesan">{k.message}</Quote>
                    {k.bkkNotes && <Quote label="Catatan BKK">{k.bkkNotes}</Quote>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {activeTab === "profil" && <StudentProfileView />}
      {activeTab === "pengaturan" && <AccountSettings />}

      {dilamar && (
        <Modal
          title={`Lamar ${dilamar.role}`}
          onClose={() => bukaFormLamaran(null)}
          footer={
            <>
              <button type="button" onClick={() => bukaFormLamaran(null)} disabled={mengirimLamaran} className={BTN_SECONDARY}>
                Batal
              </button>
              <button type="submit" form="form-lamaran" disabled={mengirimLamaran} className={BTN_PRIMARY}>
                {mengirimLamaran ? "Mengirim…" : "Kirim Lamaran"}
              </button>
            </>
          }
        >
          <p className="text-sm text-ink-600">
            Lamaran dikirim ke BKK, lalu BKK yang meneruskannya ke {dilamar.company}.
          </p>
          <form
            id="form-lamaran"
            onSubmit={(e) => {
              e.preventDefault()
              kirimLamaran(dilamar.id)
            }}
          >
            <label htmlFor="pesan-lamaran" className={LABEL}>Pesan untuk BKK (opsional)</label>
            <textarea
              id="pesan-lamaran"
              value={pesanLamaran}
              onChange={(e) => setPesanLamaran(e.target.value)}
              maxLength={1000}
              rows={4}
              placeholder="Alasan tertarik atau pengalaman yang relevan"
              className={INPUT}
            />
          </form>
          {galatLamaran && <Notice tone="error">{galatLamaran}</Notice>}
        </Modal>
      )}
    </DashboardLayout>
  )
}

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={null}>
      <StudentDashboardContent />
    </Suspense>
  )
}
