/** Tabel karya siswa untuk halaman kurasi admin dan guru. */

import React from "react"
import Image from "next/image"
import { CARD, Status, TABLE, TD, TH } from "@/components/dashboard/kit"

export const STATUS_KARYA: Record<string, { label: string; tone: "ok" | "tunggu" | "tolak" | "info" | "netral" }> = {
  pending: { label: "Menunggu", tone: "tunggu" },
  approved: { label: "Disetujui", tone: "ok" },
  revisi: { label: "Perlu revisi", tone: "info" },
  rejected: { label: "Ditolak", tone: "tolak" },
  private: { label: "Privat", tone: "netral" },
}

export function StatusKarya({ status }: { status: string }) {
  const s = STATUS_KARYA[status]
  return <Status tone={s?.tone ?? "netral"}>{s?.label ?? status}</Status>
}

export function tanggalKarya(iso: string | null): string {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
}

type Baris = {
  id: string
  title: string
  category: string
  studentName: string
  studentClass: string
  advisorName: string
  submittedAt: string
  status: string
  score: number | null
  coverImage: string | null
}

export default function TabelKarya<T extends Baris>({
  items,
  aksi,
}: {
  items: T[]
  /** Tautan atau tombol di ujung baris. */
  aksi: (item: T) => React.ReactNode
}) {
  return (
    <div className={`${CARD} overflow-x-auto`}>
      <table className={TABLE}>
        <thead>
          <tr>
            <th className={TH}>Karya</th>
            <th className={`${TH} hidden sm:table-cell`}>Siswa</th>
            <th className={`${TH} hidden lg:table-cell`}>Pembimbing</th>
            <th className={`${TH} hidden md:table-cell`}>Diajukan</th>
            <th className={`${TH} hidden lg:table-cell`}>Nilai</th>
            <th className={`${TH} hidden sm:table-cell`}>Status</th>
            <th className={TH} aria-label="Aksi"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-150">
          {items.map((p) => (
            <tr key={p.id}>
              <td className={TD}>
                <div className="flex items-start gap-3">
                  <div className="relative hidden h-11 w-16 shrink-0 overflow-hidden rounded-md bg-ink-100 sm:block">
                    {p.coverImage && <Image src={p.coverImage} alt="" fill sizes="64px" className="object-cover" />}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-ink">{p.title}</p>
                    <p className="text-ink-600">
                      {p.category}
                      <span className="sm:hidden">, {p.studentName}</span>
                    </p>
                    <div className="mt-1 sm:hidden"><StatusKarya status={p.status} /></div>
                  </div>
                </div>
              </td>
              <td className={`${TD} hidden sm:table-cell`}>
                <p>{p.studentName}</p>
                <p className="text-ink-600">{p.studentClass}</p>
              </td>
              <td className={`${TD} hidden lg:table-cell`}>{p.advisorName || "—"}</td>
              <td className={`${TD} hidden whitespace-nowrap md:table-cell`}>{tanggalKarya(p.submittedAt)}</td>
              <td className={`${TD} hidden tabular-nums lg:table-cell`}>{p.score ?? "—"}</td>
              <td className={`${TD} hidden whitespace-nowrap sm:table-cell`}><StatusKarya status={p.status} /></td>
              <td className={`${TD} text-right`}>{aksi(p)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
