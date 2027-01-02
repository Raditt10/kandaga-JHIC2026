"use client"

/**
 * Detail moderasi karya untuk admin.
 *
 * SEBELUMNYA halaman ini membaca `projectShowcases` dari lib/adminData.ts —
 * array mock di dalam kode — dan tombol "Verifikasi & Setujui" / "Tolak Karya"
 * hanya memanggil setState lokal. Halaman tetap menampilkan pesan
 * "berhasil diverifikasi dan disetujui untuk tayang di Galeri Utama!" padahal
 * TIDAK ADA data yang berubah: karya tetap berstatus pending selamanya.
 *
 * Sekarang halaman ini:
 *   - memuat karya sungguhan dari GET  /api/admin/projects/[id],
 *   - menyimpan keputusan lewat PATCH /api/admin/projects/[id],
 *   - menampilkan pesan sukses HANYA setelah server membalas sukses,
 *   - menampilkan pesan galat bila penyimpanan gagal.
 */

import React, { useState, use, useEffect, useCallback } from "react"
import Image from "next/image"
import AdminLayout from "@/components/admin/AdminLayout"
import ExtraImages from "@/components/ui/ExtraImages"
import {
  BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, CARD, DataList, H2, INPUT, LABEL, Loading, Notice, PageHeader,
} from "@/components/dashboard/kit"
import { StatusKarya, tanggalKarya } from "@/components/dashboard/TabelKarya"

interface PageProps {
  params: Promise<{ id: string }>
}

type Status = "pending" | "approved" | "revisi" | "rejected"

interface AdminProject {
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
  extraImages: string[]
  tagline: string | null
  bludNotes: string | null
  techStack: string[]
}

export default function AdminDetailModerasiPage({ params }: PageProps) {
  const resolvedParams = use(params)
  const projectId = resolvedParams.id

  const [project, setProject] = useState<AdminProject | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [curationNote, setCurationNote] = useState("")
  const [scoreInput, setScoreInput] = useState("")
  const [saving, setSaving] = useState<Status | null>(null)
  const [toast, setToast] = useState<{ text: string; type: "success" | "danger" } | null>(null)

  const showToast = useCallback((text: string, type: "success" | "danger") => {
    setToast({ text, type })
    setTimeout(() => setToast(null), 5000)
  }, [])

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const res = await fetch(`/api/admin/projects/${projectId}`, { cache: "no-store" })
        const data = await res.json()
        if (!alive) return
        if (!res.ok) {
          setLoadError(data.error || "Karya tidak ditemukan.")
        } else {
          setProject(data.project)
          setCurationNote(data.project.reviewNotes ?? "")
          setScoreInput(data.project.score === null ? "" : String(data.project.score))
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

  /** Kirim keputusan ke server. Status lokal HANYA berubah bila server sukses. */
  const submitDecision = async (action: Status) => {
    if (!project || saving) return

    if (action === "rejected" && curationNote.trim().length < 10) {
      showToast("Alasan penolakan wajib diisi minimal 10 karakter supaya siswa tahu sebabnya.", "danger")
      return
    }

    setSaving(action)
    try {
      const res = await fetch(`/api/admin/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: action === "approved" ? "approve" : action,
          reviewNotes: curationNote.trim(),
          score: scoreInput === "" ? undefined : Number(scoreInput),
        }),
      })
      const data = await res.json()

      if (!res.ok) {
        showToast(data.error || "Gagal menyimpan keputusan moderasi.", "danger")
        return
      }

      setProject(data.project)
      setCurationNote(data.project.reviewNotes ?? "")
      showToast(data.message || "Keputusan tersimpan.", action === "approved" ? "success" : "danger")
    } catch {
      showToast("Gagal menghubungi server. Keputusan tidak tersimpan.", "danger")
    } finally {
      setSaving(null)
    }
  }

  if (loading) return <AdminLayout><Loading label="Memuat karya" /></AdminLayout>

  if (loadError || !project) {
    return (
      <AdminLayout>
        <PageHeader
          title="Karya tidak ditemukan"
          description={loadError ?? "Karya ini tidak ada di basis data."}
          back={{ href: "/admin/moderasi", label: "Kurasi Karya" }}
        />
      </AdminLayout>
    )
  }

  const status = project.status

  return (
    <AdminLayout>
      <PageHeader
        title={project.title}
        description={project.tagline}
        back={{ href: "/admin/moderasi", label: "Kurasi Karya" }}
      />

      {toast && <Notice tone={toast.type === "success" ? "ok" : "error"}>{toast.text}</Notice>}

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
                <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-ink-600">
                  Siswa belum mengunggah gambar sampul
                </p>
              )}
            </div>
            <ExtraImages images={project.extraImages} title={project.title} />
          </div>

          <section>
            <h2 className={H2}>Deskripsi</h2>
            <p className="mt-2 max-w-[70ch] whitespace-pre-line text-sm leading-relaxed text-ink-700">{project.summary}</p>
          </section>

          <section>
            <h2 className={H2}>Alat dan teknologi</h2>
            <p className="mt-2 text-sm text-ink-700">{project.techStack.join(", ") || "Tidak dicantumkan."}</p>
          </section>

          {project.bludNotes && (
            <section>
              <h2 className={H2}>Kesiapan produksi (BLUD)</h2>
              <p className="mt-2 text-sm text-ink-700">{project.bludNotes}</p>
            </section>
          )}
        </div>

        <aside className={`${CARD} divide-y divide-ink-150 lg:sticky lg:top-6`}>
          <div className="space-y-4 p-5">
            <StatusKarya status={status} />
            <DataList
              items={[
                ["Siswa", project.studentName],
                ["Kelas", project.studentClass],
                ["Jurusan", project.majorLabel],
                ["Pembimbing", project.advisorName],
                ["Diajukan", tanggalKarya(project.submittedAt)],
                ["Nilai", project.score],
              ]}
            />
          </div>

          <div className="space-y-4 p-5">
            <h2 className={H2}>Keputusan</h2>
            <div>
              <label htmlFor="catatan" className={LABEL}>Catatan untuk siswa</label>
              <textarea
                id="catatan"
                rows={4}
                value={curationNote}
                onChange={(e) => setCurationNote(e.target.value)}
                className={INPUT}
              />
              <p className="mt-1 text-xs text-ink-600">Wajib minimal 10 karakter bila karya ditolak.</p>
            </div>
            <div>
              <label htmlFor="score" className={LABEL}>Nilai, 0 sampai 100 (opsional)</label>
              <input
                id="score"
                type="number"
                min={0}
                max={100}
                value={scoreInput}
                onChange={(e) => setScoreInput(e.target.value)}
                className={INPUT}
              />
            </div>
            <div className="grid gap-2">
              <button
                type="button"
                onClick={() => submitDecision("approved")}
                disabled={saving !== null}
                className={BTN_PRIMARY}
              >
                {saving === "approved" ? "Menyimpan…" : status === "approved" ? "Simpan Persetujuan" : "Setujui"}
              </button>
              <button
                type="button"
                onClick={() => submitDecision("revisi")}
                disabled={saving !== null}
                className={BTN_SECONDARY}
              >
                {saving === "revisi" ? "Menyimpan…" : "Minta Revisi"}
              </button>
              <button
                type="button"
                onClick={() => submitDecision("rejected")}
                disabled={saving !== null}
                className={BTN_DANGER}
              >
                {saving === "rejected" ? "Menyimpan…" : "Tolak"}
              </button>
            </div>
            <p className="text-xs text-ink-600">Siswa menerima notifikasi setelah keputusan disimpan.</p>
          </div>
        </aside>
      </div>
    </AdminLayout>
  )
}
