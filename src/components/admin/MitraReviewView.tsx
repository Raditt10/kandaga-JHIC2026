"use client"

import React, { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import AdminLayout from "@/components/admin/AdminLayout"
import {
  BTN_DANGER, BTN_PRIMARY, CARD, DataList, H2, INPUT, LABEL, LINK, Loading, Notice, PageHeader, Quote, Status,
} from "@/components/dashboard/kit"

type StatusMitra = "pending" | "disetujui" | "ditolak"

type MitraDetail = {
  userId: string
  namaKontak: string
  email: string
  namaPerusahaan: string
  bidang: string | null
  dokumenUrl: string | null
  status: StatusMitra
  catatanVerifikasi: string | null
  verifiedBy: string | null
  verifiedAt: string | null
  terdaftarPada: string
}

/**
 * Konteks halaman asal review. Dipakai supaya satu tampilan review yang sama
 * bisa dipakai dari menu BKK maupun Approval Rekrutmen Mitra — breadcrumb,
 * tombol kembali, dan label keputusan ikut menyesuaikan.
 */
export type MitraReviewOrigin = {
  /** URL daftar/antrian yang menjadi asal navigasi */
  queueHref: string
  /** Label breadcrumb halaman asal */
  queueLabel: string
  /** Label breadcrumb halaman aktif */
  currentLabel: string
  /** Label tombol persetujuan */
  approveLabel: string
  /** Label tombol penolakan */
  rejectLabel: string
  /** Pesan sukses setelah disetujui */
  approveSuccess: string
  /** Pesan sukses setelah ditolak */
  rejectSuccess: string
}

export const bkkReviewOrigin: MitraReviewOrigin = {
  queueHref: "/admin/bkk",
  queueLabel: "BKK & Mitra",
  currentLabel: "Review Pengajuan",
  approveLabel: "Setujui Kemitraan",
  rejectLabel: "Tolak Pengajuan",
  approveSuccess: "Akun mitra berhasil disetujui. Notifikasi dikirim otomatis ke perusahaan.",
  rejectSuccess: "Pengajuan mitra ditolak. Alasan Anda dikirim ke perusahaan.",
}

export const rekrutmenReviewOrigin: MitraReviewOrigin = {
  queueHref: "/admin/pendaftaran-mitra",
  queueLabel: "Pendaftaran Mitra",
  currentLabel: "Review Permohonan Rekrutmen",
  approveLabel: "Setujui Rekrutmen",
  rejectLabel: "Tolak Permohonan",
  approveSuccess: "Permohonan rekrutmen disetujui — kuota siap dibuka ke siswa.",
  rejectSuccess: "Permohonan rekrutmen ditolak. Alasan Anda dikirim ke perusahaan.",
}

interface MitraReviewViewProps {
  userId: string
  origin: MitraReviewOrigin
}

const STATUS_MITRA = {
  pending: { label: "Menunggu verifikasi", tone: "tunggu" },
  disetujui: { label: "Disetujui", tone: "ok" },
  ditolak: { label: "Ditolak", tone: "tolak" },
} as const

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  } catch {
    return iso
  }
}

export default function MitraReviewView({ userId, origin }: MitraReviewViewProps) {
  const router = useRouter()

  const [mitra, setMitra] = useState<MitraDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [catatan, setCatatan] = useState("")
  const [processing, setProcessing] = useState<"setujui" | "tolak" | null>(null)
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null)

  useEffect(() => {
    let active = true

    const load = async () => {
      try {
        const res = await fetch(`/api/bkk/mitra/${userId}`)
        const data = await res.json()
        if (!active) return

        if (!res.ok) {
          setLoadError(data.error || "Gagal memuat data mitra.")
        } else {
          setMitra(data.item)
          setLoadError(null)
        }
      } catch {
        if (active) setLoadError("Terjadi kesalahan jaringan.")
      } finally {
        if (active) setLoading(false)
      }
    }

    load()

    return () => {
      active = false
    }
  }, [userId])

  const isPending = mitra?.status === "pending"
  const catatanValid = catatan.trim().length >= 10

  const submitKeputusan = async (action: "setujui" | "tolak") => {
    if (!mitra || !isPending) return

    if (action === "tolak" && !catatanValid) {
      setFeedback({ type: "error", text: "Alasan penolakan wajib diisi minimal 10 karakter." })
      return
    }

    setProcessing(action)
    setFeedback(null)

    try {
      const res = await fetch("/api/bkk/verifikasi", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: mitra.userId, action, catatan: action === "tolak" ? catatan : undefined }),
      })
      const result = await res.json()

      if (!res.ok) {
        setFeedback({ type: "error", text: result.error || "Gagal memproses keputusan verifikasi." })
        return
      }

      setMitra((prev) => (prev ? { ...prev, status: action === "setujui" ? "disetujui" : "ditolak" } : prev))
      setFeedback({
        type: "success",
        text: action === "setujui" ? origin.approveSuccess : origin.rejectSuccess,
      })

      // Kembali ke antrian supaya daftar & statistik ikut diperbarui.
      setTimeout(() => router.push(origin.queueHref), 1600)
    } catch {
      setFeedback({ type: "error", text: "Terjadi kesalahan jaringan saat memproses keputusan." })
    } finally {
      setProcessing(null)
    }
  }

  const back = { href: origin.queueHref, label: origin.queueLabel }

  if (loading) return <AdminLayout><Loading label="Memuat pengajuan" /></AdminLayout>
  if (loadError || !mitra) {
    return (
      <AdminLayout>
        <PageHeader title="Data mitra tidak dapat ditampilkan" description={loadError} back={back} />
      </AdminLayout>
    )
  }

  const status = STATUS_MITRA[mitra.status]

  return (
    <AdminLayout>
      <PageHeader title={mitra.namaPerusahaan} description={origin.currentLabel} back={back} />

      {feedback && <Notice tone={feedback.type === "success" ? "ok" : "error"}>{feedback.text}</Notice>}

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className={`${CARD} space-y-6 p-6`}>
          <Status tone={status.tone}>{status.label}</Status>
          <DataList
            items={[
              ["Narahubung", mitra.namaKontak],
              ["Email", mitra.email],
              ["Bidang usaha", mitra.bidang],
              ["Tanggal daftar", formatDate(mitra.terdaftarPada)],
              ["Dokumen legalitas", mitra.dokumenUrl ? (
                <a key="dok" href={mitra.dokumenUrl} target="_blank" rel="noreferrer" className={LINK}>Lihat dokumen</a>
              ) : "Tidak ada dokumen diunggah"],
              ...(isPending
                ? []
                : [[
                    "Diputuskan oleh",
                    [mitra.verifiedBy, mitra.verifiedAt && formatDate(mitra.verifiedAt)].filter(Boolean).join(", "),
                  ] as [string, string]]),
            ]}
          />
          {mitra.catatanVerifikasi && (
            <Quote label={isPending ? "Pengajuan ulang. Alasan penolakan sebelumnya" : "Alasan"}>
              {mitra.catatanVerifikasi}
            </Quote>
          )}
        </div>

        {isPending && (
          <aside className={`${CARD} space-y-4 p-5 lg:sticky lg:top-6`}>
            <h2 className={H2}>Keputusan</h2>
            <p className="text-sm text-ink-600">
              Cocokkan nama perusahaan dengan dokumennya, dan pastikan email narahubung resmi.
            </p>
            <div>
              <label htmlFor="catatan-mitra" className={LABEL}>Alasan penolakan</label>
              <textarea
                id="catatan-mitra"
                rows={4}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                disabled={processing !== null}
                className={INPUT}
              />
              <p className="mt-1 text-xs text-ink-600">Hanya diperlukan saat menolak, minimal 10 karakter.</p>
            </div>
            <div className="grid gap-2">
              <button
                type="button"
                disabled={processing !== null}
                onClick={() => submitKeputusan("setujui")}
                className={BTN_PRIMARY}
              >
                {processing === "setujui" ? "Memproses…" : origin.approveLabel}
              </button>
              <button
                type="button"
                disabled={processing !== null || !catatanValid}
                onClick={() => submitKeputusan("tolak")}
                className={BTN_DANGER}
              >
                {processing === "tolak" ? "Memproses…" : origin.rejectLabel}
              </button>
            </div>
          </aside>
        )}
      </div>
    </AdminLayout>
  )
}
