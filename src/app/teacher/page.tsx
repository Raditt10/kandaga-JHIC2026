"use client"

import React, { useEffect, useState, Suspense } from "react"
import Image from "next/image"
import { useSearchParams } from "next/navigation"
import DashboardLayout, { DashboardTab } from "@/components/DashboardLayout"
import AccountSettings from "@/components/settings/AccountSettings"
import TeacherProfileView from "@/components/profile/TeacherProfileView"
import { EmptyState } from "@/components/ui/EmptyState"
import ExtraImages from "@/components/ui/ExtraImages"
import DeleteRequests from "@/components/teacher/DeleteRequests"
import { FilterDropdown } from "@/components/ui/FilterDropdown"
import {
  BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, CARD, DataList, H2, INPUT, LABEL, LINK, Loading, Modal, Notice,
  PageHeader, Pagination, Quote, StatStrip, Tabs,
} from "@/components/dashboard/kit"
import TabelKarya, { StatusKarya, tanggalKarya } from "@/components/dashboard/TabelKarya"
import { CheckCircle2, FolderGit2, LayoutDashboard } from "lucide-react"

// ── Tipe data dari /api/teacher/projects ────────────────────────────────
type TProject = {
  id: string
  title: string
  summary: string
  category: string
  majorLabel: string
  studentName: string
  studentClass: string
  advisorName: string
  submittedAt: string
  publishedAt: string | null
  status: string
  score: number | null
  reviewNotes: string | null
  techStack: string[]
  badges: { badgeId: number; name: string; tier: string; awardedAt: string }[]
  coverImage: string | null
  extraImages: string[]
  tagline: string | null
  bludNotes: string | null
  deleteRequestedAt: string | null
}

type TStats = { menunggu: number; disetujui: number; revisi: number; siswaBimbingan: number }

const PAGE_SIZE = 15

const BADGE_TIER = [
  { tier: "gold", label: "Karya Unggulan", desc: "Terbaik di jurusannya" },
  { tier: "silver", label: "Karya Terpilih", desc: "Berkualitas dan layak disorot" },
  { tier: "bronze", label: "Karya Baik", desc: "Memenuhi standar dengan baik" },
]

const DIALOG_KURASI = {
  approve: { judul: "Setujui dan tayangkan karya", tombol: "Setujui" },
  revisi: { judul: "Minta revisi", tombol: "Kirim Catatan" },
  reject: { judul: "Tolak karya", tombol: "Tolak Karya" },
}

const VALID_TABS = ["dashboard", "antrean", "karya-terverifikasi", "profil", "pengaturan"]
/** Alamat lama yang isinya sudah digabung ke "Karya Terverifikasi". */
const TAB_LAMA = ["siswa-bimbingan", "riwayat"]

/** Daftar karya dengan pencarian dan filter, dipakai menu Kurasi Karya dan Karya Terverifikasi. */
function DaftarKarya({
  projects,
  bisaUrut = false,
  onLihat,
}: {
  projects: TProject[]
  bisaUrut?: boolean
  onLihat: (p: TProject) => void
}) {
  const [cari, setCari] = useState("")
  const [jurusan, setJurusan] = useState("all")
  const [urutan, setUrutan] = useState("newest")
  const [page, setPage] = useState(1)

  const q = cari.trim().toLowerCase()
  const hasil = projects.filter(
    (p) =>
      (jurusan === "all" || p.category === jurusan) &&
      `${p.title} ${p.studentName} ${p.studentClass} ${p.advisorName} ${p.summary} ${p.techStack.join(" ")}`
        .toLowerCase()
        .includes(q)
  )
  if (bisaUrut) {
    hasil.sort((a, b) =>
      urutan === "score-desc"
        ? (b.score ?? 0) - (a.score ?? 0)
        : urutan === "score-asc"
        ? (a.score ?? 0) - (b.score ?? 0)
        : Date.parse(b.publishedAt ?? b.submittedAt) - Date.parse(a.publishedAt ?? a.submittedAt)
    )
  }
  const totalPages = Math.max(1, Math.ceil(hasil.length / PAGE_SIZE))
  const halaman = Math.min(page, totalPages)

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <input
          type="search"
          aria-label="Cari karya atau siswa"
          placeholder="Cari karya atau siswa"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          className={`${INPUT} sm:max-w-sm`}
        />
        <div className="flex flex-wrap gap-3">
          <FilterDropdown
            label="Jurusan"
            value={jurusan}
            onChange={setJurusan}
            options={[
              { value: "all", label: "Semua" },
              { value: "RPL", label: "RPL" },
              { value: "TKJ", label: "TKJ" },
              { value: "KA", label: "Analis Kimia" },
            ]}
          />
          {bisaUrut && (
            <FilterDropdown
              label="Urutan"
              value={urutan}
              onChange={setUrutan}
              options={[
                { value: "newest", label: "Terbaru" },
                { value: "score-desc", label: "Nilai tertinggi" },
                { value: "score-asc", label: "Nilai terendah" },
              ]}
            />
          )}
        </div>
      </div>

      {hasil.length === 0 ? (
        <div className={CARD}>
          <EmptyState
            title={projects.length === 0 ? "Belum ada karya di sini" : "Karya tidak ditemukan"}
            description={
              projects.length === 0
                ? "Karya siswa akan muncul setelah diajukan atau diputuskan."
                : "Tidak ada karya yang sesuai dengan filter atau kata kunci."
            }
          />
        </div>
      ) : (
        <>
          <TabelKarya
            items={hasil.slice((halaman - 1) * PAGE_SIZE, halaman * PAGE_SIZE)}
            aksi={(p) => <button type="button" onClick={() => onLihat(p)} className={LINK}>Tinjau</button>}
          />
          <Pagination page={halaman} totalPages={totalPages} onChange={setPage} info={`${hasil.length} karya`} />
        </>
      )}
    </>
  )
}

function TeacherDashboardContent() {
  // Tab aktif hanya disimpan di URL, jadi hasil render server dan browser selalu sama.
  const tabParam = useSearchParams().get("tab") ?? "dashboard"
  const activeTab = TAB_LAMA.includes(tabParam)
    ? "karya-terverifikasi"
    : VALID_TABS.includes(tabParam)
    ? tabParam
    : "dashboard"

  const handleTabChange = (tabId: string) => {
    window.history.replaceState(null, "", tabId === "dashboard" ? "/teacher" : `/teacher?tab=${tabId}`)
    window.scrollTo(0, 0)
  }

  // ── Data dari database ──────────────────────────────────────────────
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<TStats>({ menunggu: 0, disetujui: 0, revisi: 0, siswaBimbingan: 0 })
  const [antrean, setAntrean] = useState<TProject[]>([])
  const [riwayat, setRiwayat] = useState<TProject[]>([])

  const [statusFilter, setStatusFilter] = useState("all")
  const [detailProject, setDetailProject] = useState<TProject | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  // ── Dialog kurasi ───────────────────────────────────────────────────
  const [review, setReview] = useState<{ item: TProject; action: "approve" | "revisi" | "reject" } | null>(null)
  const [notes, setNotes] = useState("")
  const [score, setScore] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  // ── Dialog badge ────────────────────────────────────────────────────
  const [badgeTarget, setBadgeTarget] = useState<TProject | null>(null)
  const [badgeSubmitting, setBadgeSubmitting] = useState(false)
  const [badgeError, setBadgeError] = useState<string | null>(null)

  const muat = async () => {
    setError(null)
    try {
      const res = await fetch("/api/teacher/projects", { cache: "no-store" })
      const data = await res.json()
      if (data.error) setError(data.error)
      else if (!res.ok) setError("Gagal memuat data kurasi.")
      if (res.ok) {
        if (data.stats) setStats(data.stats)
        setAntrean(data.antrean ?? [])
        setRiwayat(data.riwayat ?? [])
      }
    } catch {
      setError("Terjadi kesalahan koneksi saat memuat data kurasi.")
    }
    setLoading(false)
  }

  useEffect(() => {
    muat()
  }, [])

  const semua = [...new Map([...antrean, ...riwayat].map((p) => [p.id, p])).values()]
  const jumlah = (status: string) => semua.filter((p) => p.status === status).length
  const permintaanHapus = riwayat.filter((p) => p.deleteRequestedAt)

  const bukaReview = (item: TProject, action: "approve" | "revisi" | "reject") => {
    setReview({ item, action })
    setNotes("")
    setScore("")
    setFormError(null)
  }

  const kirimReview = async () => {
    if (!review) return
    if (review.action !== "approve" && notes.trim().length < 10) {
      setFormError("Catatan wajib diisi, minimal 10 karakter.")
      return
    }
    setSubmitting(true)
    setFormError(null)
    try {
      const res = await fetch(`/api/teacher/projects/${review.item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: review.action,
          reviewNotes: notes,
          score: score === "" ? undefined : Number(score),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setFormError(data.error || "Gagal menyimpan hasil kurasi.")
        setSubmitting(false)
        return
      }
      setToast(
        review.action === "approve"
          ? "Karya disetujui dan kini tayang di Galeri Kandaga."
          : review.action === "reject"
          ? "Karya ditolak. Siswa sudah menerima notifikasi."
          : "Catatan revisi sudah dikirim ke akun siswa."
      )
      setReview(null)
      setDetailProject(null)
      setSubmitting(false)
      muat()
    } catch {
      setFormError("Terjadi kesalahan koneksi.")
      setSubmitting(false)
    }
  }

  const kirimBadge = async (tier: string | null) => {
    if (!badgeTarget) return
    setBadgeSubmitting(true)
    setBadgeError(null)
    try {
      const res = await fetch(`/api/teacher/projects/${badgeTarget.id}/badge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier }),
      })
      const data = await res.json()
      if (!res.ok) {
        setBadgeError(data.error ?? "Gagal memproses badge.")
        setBadgeSubmitting(false)
        return
      }
      setToast(tier ? `Badge ${data.badges?.[0]?.name} diberikan.` : "Badge karya berhasil dicabut.")
      setBadgeTarget(null)
      setDetailProject(null)
      muat()
    } catch {
      setBadgeError("Terjadi kesalahan koneksi.")
    } finally {
      setBadgeSubmitting(false)
    }
  }

  const teacherTabs: DashboardTab[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    {
      id: "antrean",
      label: "Kurasi Karya",
      icon: FolderGit2,
      badge: stats.menunggu > 0 ? `${stats.menunggu}` : undefined,
    },
    { id: "karya-terverifikasi", label: "Karya Terverifikasi", icon: CheckCircle2 },
  ]

  const halamanKarya = activeTab !== "profil" && activeTab !== "pengaturan"

  return (
    <DashboardLayout
      roleTitle="Guru"
      roleSlug="teacher"
      tabs={teacherTabs}
      activeTab={activeTab}
      onTabChange={handleTabChange}
    >
      {activeTab === "dashboard" && (
        <PageHeader title="Dashboard" description="Karya siswa yang perlu Anda periksa dan hasil kurasi sejauh ini." />
      )}
      {activeTab === "antrean" && (
        <PageHeader title="Kurasi Karya" description="Semua karya siswa dalam lingkup kurasi Anda." />
      )}
      {activeTab === "karya-terverifikasi" && (
        <PageHeader title="Karya Terverifikasi" description="Karya yang sudah disetujui dan tayang di galeri publik." />
      )}

      {halamanKarya && toast && (
        <Notice tone="ok">
          {toast}{" "}
          <button type="button" onClick={() => setToast(null)} className={LINK}>Tutup</button>
        </Notice>
      )}
      {halamanKarya && error && <Notice tone="error">{error}</Notice>}
      {halamanKarya && loading && <Loading />}

      {!loading && activeTab === "dashboard" && (
        <>
          <StatStrip
            items={[
              {
                label: "Menunggu kurasi",
                value: stats.menunggu,
                onSelect: () => {
                  setStatusFilter("pending")
                  handleTabChange("antrean")
                },
              },
              {
                label: "Perlu revisi siswa",
                value: stats.revisi,
                onSelect: () => {
                  setStatusFilter("revisi")
                  handleTabChange("antrean")
                },
              },
              {
                label: "Disetujui",
                value: stats.disetujui,
                onSelect: () => handleTabChange("karya-terverifikasi"),
              },
              { label: "Siswa bimbingan", value: stats.siswaBimbingan },
            ]}
          />

          <DeleteRequests
            items={permintaanHapus}
            onLihat={(id) => setDetailProject(riwayat.find((p) => p.id === id) ?? null)}
            onSelesai={(pesan) => {
              setToast(pesan)
              muat()
            }}
          />

          <section className="space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className={H2}>Menunggu kurasi</h2>
              <button type="button" onClick={() => handleTabChange("antrean")} className={LINK}>Semua karya</button>
            </div>
            {antrean.length === 0 ? (
              <p className={`${CARD} px-5 py-8 text-sm text-ink-600`}>
                Tidak ada karya yang menunggu. Pengajuan baru dari siswa akan muncul di sini.
              </p>
            ) : (
              <TabelKarya
                items={antrean.slice(0, 5)}
                aksi={(p) => <button type="button" onClick={() => setDetailProject(p)} className={LINK}>Tinjau</button>}
              />
            )}
          </section>
        </>
      )}

      {!loading && activeTab === "antrean" && (
        <div className="space-y-5">
          <Tabs
            label="Filter status karya"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "all", label: "Semua", count: semua.length },
              { value: "pending", label: "Menunggu", count: jumlah("pending") },
              { value: "approved", label: "Disetujui", count: jumlah("approved") },
              { value: "revisi", label: "Perlu revisi", count: jumlah("revisi") },
              { value: "rejected", label: "Ditolak", count: jumlah("rejected") },
            ]}
          />
          <DaftarKarya
            projects={statusFilter === "all" ? semua : semua.filter((p) => p.status === statusFilter)}
            onLihat={setDetailProject}
          />
        </div>
      )}

      {!loading && activeTab === "karya-terverifikasi" && (
        <div className="space-y-5">
          <DaftarKarya projects={semua.filter((p) => p.status === "approved")} bisaUrut onLihat={setDetailProject} />
        </div>
      )}

      {activeTab === "profil" && <TeacherProfileView />}
      {activeTab === "pengaturan" && <AccountSettings />}

      {/* ── Detail karya ── */}
      {detailProject && (
        <Modal
          title={detailProject.title}
          onClose={() => setDetailProject(null)}
          footer={
            <>
              <button type="button" onClick={() => setDetailProject(null)} className={`${BTN_SECONDARY} mr-auto`}>
                Tutup
              </button>
              <button type="button" onClick={() => bukaReview(detailProject, "reject")} className={BTN_DANGER}>
                Tolak
              </button>
              <button type="button" onClick={() => bukaReview(detailProject, "revisi")} className={BTN_SECONDARY}>
                Minta Revisi
              </button>
              <button type="button" onClick={() => bukaReview(detailProject, "approve")} className={BTN_PRIMARY}>
                Setujui
              </button>
            </>
          }
        >
          {detailProject.coverImage && (
            <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-ink-150 bg-ink-100">
              <Image
                src={detailProject.coverImage}
                alt={`Sampul ${detailProject.title}`}
                fill
                sizes="(max-width: 640px) 100vw, 530px"
                className="object-cover"
              />
            </div>
          )}
          <ExtraImages images={detailProject.extraImages} title={detailProject.title} />

          <StatusKarya status={detailProject.status} />
          <DataList
            items={[
              ["Siswa", `${detailProject.studentName}, ${detailProject.studentClass}`],
              ["Jurusan", detailProject.majorLabel],
              ["Pembimbing", detailProject.advisorName],
              ["Nilai", detailProject.score],
              ["Diajukan", tanggalKarya(detailProject.submittedAt)],
              ["Tayang", tanggalKarya(detailProject.publishedAt)],
            ]}
          />

          <div>
            <h3 className={H2}>Deskripsi</h3>
            {detailProject.tagline && <p className="mt-2 text-sm font-medium text-ink">{detailProject.tagline}</p>}
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-700">{detailProject.summary}</p>
          </div>

          {detailProject.techStack.length > 0 && (
            <div>
              <h3 className={H2}>Alat dan teknologi</h3>
              <p className="mt-2 text-sm text-ink-700">{detailProject.techStack.join(", ")}</p>
            </div>
          )}

          {detailProject.bludNotes && (
            <div>
              <h3 className={H2}>Kesiapan produksi (BLUD)</h3>
              <p className="mt-2 text-sm text-ink-700">{detailProject.bludNotes}</p>
            </div>
          )}

          {detailProject.reviewNotes && <Quote label="Catatan kurasi terakhir">{detailProject.reviewNotes}</Quote>}

          <div className="flex items-center justify-between gap-4 border-t border-ink-150 pt-4">
            <p className="text-sm text-ink-700">
              {detailProject.badges[0]
                ? `Badge ${detailProject.badges[0].name}, diberikan ${tanggalKarya(detailProject.badges[0].awardedAt)}`
                : "Belum ada badge."}
            </p>
            <button
              type="button"
              onClick={() => {
                setBadgeTarget(detailProject)
                setBadgeError(null)
              }}
              className={LINK}
            >
              {detailProject.badges[0] ? "Ubah Badge" : "Beri Badge"}
            </button>
          </div>
        </Modal>
      )}

      {/* ── Dialog badge ── */}
      {badgeTarget && (
        <Modal
          title="Badge karya"
          onClose={() => setBadgeTarget(null)}
          footer={
            <>
              {badgeTarget.badges.length > 0 && (
                <button
                  type="button"
                  disabled={badgeSubmitting}
                  onClick={() => kirimBadge(null)}
                  className={`${BTN_DANGER} mr-auto`}
                >
                  Cabut Badge
                </button>
              )}
              <button type="button" onClick={() => setBadgeTarget(null)} className={BTN_SECONDARY}>Tutup</button>
            </>
          }
        >
          <p className="text-sm text-ink-600">
            Badge bersifat opsional dan tidak mengubah status tayang {badgeTarget.title}.
          </p>
          {badgeError && <Notice tone="error">{badgeError}</Notice>}
          <ul className="divide-y divide-ink-150 border-y border-ink-150">
            {BADGE_TIER.map((b) => {
              const aktif = badgeTarget.badges[0]?.tier === b.tier
              return (
                <li key={b.tier} className="flex items-center justify-between gap-4 py-3.5">
                  <div>
                    <p className="text-sm font-medium text-ink">{b.label}</p>
                    <p className="text-sm text-ink-600">{b.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={badgeSubmitting || aktif}
                    onClick={() => kirimBadge(b.tier)}
                    className={BTN_SECONDARY}
                  >
                    {aktif ? "Terpasang" : "Pilih"}
                  </button>
                </li>
              )
            })}
          </ul>
        </Modal>
      )}

      {/* ── Dialog kurasi ── */}
      {review && (
        <Modal
          title={DIALOG_KURASI[review.action].judul}
          onClose={() => setReview(null)}
          footer={
            <>
              <button type="button" onClick={() => setReview(null)} className={BTN_SECONDARY}>Batal</button>
              <button
                type="button"
                onClick={kirimReview}
                disabled={submitting}
                className={review.action === "reject" ? BTN_DANGER : BTN_PRIMARY}
              >
                {submitting ? "Menyimpan…" : DIALOG_KURASI[review.action].tombol}
              </button>
            </>
          }
        >
          <p className="text-sm text-ink-700">{review.item.title}, {review.item.studentName}</p>
          {review.action === "reject" && (
            <Notice tone="info">Penolakan bersifat final. Karya tidak kembali ke antrean.</Notice>
          )}
          {review.action === "approve" && (
            <div>
              <label htmlFor="nilai-kurasi" className={LABEL}>Nilai, 0 sampai 100 (opsional)</label>
              <input
                id="nilai-kurasi"
                type="number"
                min={0}
                max={100}
                value={score}
                onChange={(e) => setScore(e.target.value)}
                className={INPUT}
              />
            </div>
          )}
          <div>
            <label htmlFor="catatan-kurasi" className={LABEL}>
              Catatan untuk siswa {review.action === "approve" ? "(opsional)" : "(wajib, minimal 10 karakter)"}
            </label>
            <textarea
              id="catatan-kurasi"
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={INPUT}
            />
          </div>
          {formError && <Notice tone="error">{formError}</Notice>}
        </Modal>
      )}
    </DashboardLayout>
  )
}

export default function TeacherDashboardPage() {
  return (
    <Suspense fallback={null}>
      <TeacherDashboardContent />
    </Suspense>
  )
}
