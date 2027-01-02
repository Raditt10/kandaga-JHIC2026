"use client"

import React, { useState, use, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import DashboardLayout from "@/components/DashboardLayout"
import ExtraImages from "@/components/ui/ExtraImages"
import {
  BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, CARD, DataList, H2, INPUT, LABEL, LINK, Loading, Modal, Notice,
  PageHeader, Quote,
} from "@/components/dashboard/kit"
import { StatusKarya, tanggalKarya } from "@/components/dashboard/TabelKarya"

interface PageProps {
  params: Promise<{ id: string }>
}

interface StudentDetailProject {
  id: string
  title: string
  description: string
  major: string
  majorLabel: string
  category?: string
  studentName: string
  studentClass: string
  studentAvatar?: string
  advisor?: {
    name?: string
    role?: string
    reviewNotes?: string
  }
  createdAt: string
  status: string
  score: number | null
  reviewNotes: string | null
  deleteRequestedAt: string | null
  coverImage: string | null
  galleryImages: string[]
  tagline?: string
  bludNotes?: string
  tools: string[]
  solutionHighlights?: string[]
  isPrivate: boolean
  metrics?: {
    views?: number
    likes?: number
  }
  links?: {
    githubUrl?: string
    demoUrl?: string
  }
}

const BACK = { href: "/student?tab=karya-saya", label: "Karya Saya" }

export default function StudentProjectDetailPage({ params }: PageProps) {
  const resolvedParams = use(params)
  const projectId = resolvedParams.id

  const router = useRouter()

  const [project, setProject] = useState<StudentDetailProject | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showRequestDeleteModal, setShowRequestDeleteModal] = useState(false)
  const [confirmTitleInput, setConfirmTitleInput] = useState("")

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const res = await fetch(`/api/student/projects/${projectId}`, { cache: "no-store" })
        const data = await res.json()
        if (!alive) return
        if (!res.ok) {
          setLoadError(data.error || "Karya tidak ditemukan.")
        } else {
          setProject(data.project)
        }
      } catch {
        if (alive) setLoadError("Gagal menghubungi server.")
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [projectId])

  if (loading || loadError || !project) {
    return (
      <DashboardLayout roleTitle="Siswa" roleSlug="student" activeTab="karya-saya">
        {loading ? (
          <Loading label="Memuat karya" />
        ) : (
          <PageHeader
            title="Karya tidak ditemukan"
            description={loadError ?? "Karya ini tidak ada di portofolio Anda."}
            back={BACK}
          />
        )}
      </DashboardLayout>
    )
  }

  const isApproved = project.status === "approved"
  const catatan = project.reviewNotes || project.advisor?.reviewNotes
  // Penawaran BLUD disimpan sebagai salah satu poin keunggulan, mis.
  // "Tersedia Komersialisasi BLUD (Produk Jadi / Lisensi — Estimasi: 1.299.000)"
  const poin = project.solutionHighlights ?? []
  const keunggulan = poin.filter((h) => !h.includes("Komersialisasi BLUD"))
  const blud = poin.find((h) => h.includes("Komersialisasi BLUD"))
  const [bludTipe, bludHarga] = (blud?.match(/\(([^)]+)\)/)?.[1] ?? "").split("—").map((t) => t.trim())

  const handleDelete = async (confirmationTitle?: string) => {
    setDeleting(true)
    setActionError(null)
    try {
      const res = await fetch(`/api/student/projects/${projectId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(confirmationTitle ? { confirmationTitle } : {}),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Gagal menghapus karya.")
      if (data.requested) {
        // Belum terhapus: menunggu keputusan guru, jadi tetap di halaman ini.
        setProject({ ...project, deleteRequestedAt: new Date().toISOString() })
        setShowRequestDeleteModal(false)
        setDeleting(false)
        return
      }
      router.push("/student?tab=karya-saya&deleted=true")
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Gagal menghapus karya.")
      setDeleting(false)
      setShowDeleteModal(false)
      setShowRequestDeleteModal(false)
    }
  }

  const judulCocok = confirmTitleInput.trim() === project.title.trim()

  return (
    <DashboardLayout roleTitle="Siswa" roleSlug="student" activeTab="karya-saya">
      <PageHeader
        title={project.title}
        description={project.tagline}
        back={BACK}
        actions={
          <>
            {!(isApproved && project.deleteRequestedAt) && (
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setConfirmTitleInput("")
                  setActionError(null)
                  if (isApproved) setShowRequestDeleteModal(true)
                  else setShowDeleteModal(true)
                }}
                className={BTN_DANGER}
              >
                {isApproved ? "Ajukan Hapus" : "Hapus"}
              </button>
            )}
            {!isApproved && (
              <Link href={`/student/create-project?edit=${project.id}`} className={BTN_PRIMARY}>Edit Karya</Link>
            )}
          </>
        }
      />

      {actionError && <Notice tone="error">{actionError}</Notice>}
      {isApproved && project.deleteRequestedAt && (
        <Notice tone="info">
          Permintaan hapus dikirim {tanggalKarya(project.deleteRequestedAt)} dan menunggu keputusan guru. Karya tetap
          tayang sampai disetujui.
        </Notice>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-8">
          <div className="space-y-3">
            <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-ink-150 bg-ink-100">
              {project.coverImage ? (
                <Image
                  src={project.coverImage}
                  alt={`Sampul ${project.title}`}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 780px"
                  className="object-cover"
                />
              ) : (
                <p className="absolute inset-0 flex items-center justify-center text-sm text-ink-600">
                  Gambar sampul belum diunggah
                </p>
              )}
            </div>
            <ExtraImages
              images={project.galleryImages.filter((url) => url !== project.coverImage)}
              title={project.title}
            />
          </div>

          <section>
            <h2 className={H2}>Deskripsi</h2>
            <p className="mt-2 max-w-[70ch] whitespace-pre-line text-sm leading-relaxed text-ink-700">
              {project.description || "Belum ada deskripsi."}
            </p>
          </section>

          {keunggulan.length > 0 && (
            <section>
              <h2 className={H2}>Keunggulan</h2>
              <ul className="mt-2 max-w-[70ch] list-disc space-y-1 pl-5 text-sm text-ink-700">
                {keunggulan.map((h) => <li key={h}>{h}</li>)}
              </ul>
            </section>
          )}

          <section>
            <h2 className={H2}>Alat dan teknologi</h2>
            <p className="mt-2 text-sm text-ink-700">{project.tools?.join(", ") || "Belum dicantumkan."}</p>
          </section>

          {blud && (
            <section className="space-y-4">
              <h2 className={H2}>Penawaran lewat BLUD</h2>
              <DataList
                items={[
                  ["Bentuk", bludTipe],
                  ["Estimasi harga", bludHarga?.replace("Estimasi:", "").trim()],
                  ["Kesiapan produksi", project.bludNotes],
                ]}
              />
            </section>
          )}
        </div>

        <aside className={`${CARD} divide-y divide-ink-150 lg:sticky lg:top-6`}>
          <div className="space-y-4 p-5">
            <StatusKarya status={project.status} />
            <DataList
              items={[
                ["Diajukan", tanggalKarya(project.createdAt)],
                ["Nilai", project.score],
                ["Pembimbing", project.advisor?.name],
                ["Jurusan", project.majorLabel],
              ]}
            />
          </div>

          <div className="space-y-3 p-5">
            <h2 className={H2}>Catatan guru</h2>
            {catatan ? (
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink-700">{catatan}</p>
            ) : (
              <p className="text-sm text-ink-600">Belum ada catatan.</p>
            )}
            {isApproved && (
              <p className="text-sm text-ink-600">
                Karya ini sudah disetujui, jadi isinya terkunci. Untuk memperbaruinya, unggah sebagai karya baru.
              </p>
            )}
          </div>

          {(project.links?.demoUrl || project.links?.githubUrl) && (
            <div className="flex flex-col items-start gap-2 p-5">
              <h2 className={H2}>Tautan</h2>
              {project.links.demoUrl && (
                <a href={project.links.demoUrl} target="_blank" rel="noopener noreferrer" className={LINK}>Demo</a>
              )}
              {project.links.githubUrl && (
                <a href={project.links.githubUrl} target="_blank" rel="noopener noreferrer" className={LINK}>Repositori</a>
              )}
            </div>
          )}
        </aside>
      </div>

      {showDeleteModal && (
        <Modal
          title="Hapus karya?"
          onClose={() => setShowDeleteModal(false)}
          footer={
            <>
              <button type="button" onClick={() => setShowDeleteModal(false)} disabled={deleting} className={BTN_SECONDARY}>
                Batal
              </button>
              <button type="button" onClick={() => handleDelete()} disabled={deleting} className={BTN_DANGER}>
                {deleting ? "Menghapus…" : "Ya, Hapus"}
              </button>
            </>
          }
        >
          <p className="text-sm text-ink-700">
            <strong className="font-semibold text-ink">{project.title}</strong> akan hilang dari daftar karya Anda dan
            dipindahkan ke arsip.
          </p>
        </Modal>
      )}

      {showRequestDeleteModal && (
        <Modal
          title="Ajukan hapus karya"
          onClose={() => setShowRequestDeleteModal(false)}
          footer={
            <>
              <button
                type="button"
                onClick={() => setShowRequestDeleteModal(false)}
                disabled={deleting}
                className={BTN_SECONDARY}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleDelete(confirmTitleInput.trim())}
                disabled={deleting || !judulCocok}
                className={BTN_DANGER}
              >
                {deleting ? "Mengirim…" : "Ajukan Hapus"}
              </button>
            </>
          }
        >
          <p className="text-sm text-ink-700">
            Karya ini sudah disetujui, jadi penghapusannya perlu persetujuan guru. Karya tetap tayang sampai disetujui.
          </p>
          <Quote label="Judul karya">{project.title}</Quote>
          <div>
            <label htmlFor="konfirmasi-judul" className={LABEL}>Ketik judul di atas untuk mengonfirmasi</label>
            <input
              id="konfirmasi-judul"
              type="text"
              value={confirmTitleInput}
              onChange={(e) => setConfirmTitleInput(e.target.value)}
              className={INPUT}
              autoFocus
            />
            {confirmTitleInput && !judulCocok && <p className="mt-1 text-sm text-ink-600">Judul belum sama persis.</p>}
          </div>
        </Modal>
      )}
    </DashboardLayout>
  )
}
