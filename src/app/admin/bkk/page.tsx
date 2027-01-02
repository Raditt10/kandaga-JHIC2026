"use client"

import React, { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import AdminLayout from "@/components/admin/AdminLayout"
import { EmptyState } from "@/components/ui/EmptyState"
import {
  BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, CARD, DataList, INPUT, LABEL, LINK, Loading, Modal, Notice,
  PageHeader, Status, Surel, TABLE, Tabs, TD, TH,
} from "@/components/dashboard/kit"

const STATUS_MITRA = {
  pending: { label: "Menunggu", tone: "tunggu" },
  disetujui: { label: "Disetujui", tone: "ok" },
  ditolak: { label: "Ditolak", tone: "tolak" },
} as const

type AntrianItem = {
  userId: string
  namaKontak: string
  email: string
  namaPerusahaan: string
  bidang: string | null
  dokumenUrl: string | null
  terdaftarPada: string
}

type MitraItem = {
  userId: string
  namaKontak: string
  email: string
  namaPerusahaan: string
  bidang: string | null
  dokumenUrl: string | null
  status: "pending" | "disetujui" | "ditolak"
  catatanVerifikasi: string | null
  verifiedBy: string | null
  verifiedAt: string | null
  terdaftarPada: string
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  } catch {
    return iso
  }
}

export default function AdminBkkPage() {
  const [tab, setTab] = useState<"antrian" | "disetujui" | "ditolak" | "all">("antrian")
  const [antrian, setAntrian] = useState<AntrianItem[]>([])
  const [allMitra, setAllMitra] = useState<MitraItem[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null)

  // Modal detail
  const [selectedItem, setSelectedItem] = useState<AntrianItem | null>(null)
  const [catatanTolak, setCatatanTolak] = useState("")
  const [showTolakInput, setShowTolakInput] = useState(false)

  const [searchQuery, setSearchQuery] = useState("")

  const fetchAntrian = useCallback(async () => {
    try {
      const res = await fetch("/api/bkk/verifikasi")
      if (res.ok) {
        const data = await res.json()
        setAntrian(data.items || [])
      }
    } catch (err) {
      console.error("Gagal load antrian:", err)
    }
  }, [])

  const fetchAllMitra = useCallback(async () => {
    try {
      const res = await fetch("/api/bkk/mitra")
      if (res.ok) {
        const data = await res.json()
        setAllMitra(data.items || [])
      }
    } catch (err) {
      console.error("Gagal load semua mitra:", err)
    }
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)
    await Promise.all([fetchAntrian(), fetchAllMitra()])
    setLoading(false)
  }, [fetchAntrian, fetchAllMitra])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleAction = async (userId: string, action: "setujui" | "tolak", catatan?: string) => {
    if (action === "tolak" && (!catatan || catatan.trim().length < 10)) {
      setNotification({ type: "error", message: "Alasan penolakan minimal 10 karakter." })
      return
    }

    setActionLoading(userId)
    try {
      const res = await fetch("/api/bkk/verifikasi", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action, catatan }),
      })
      const result = await res.json()

      if (res.ok) {
        setNotification({
          type: "success",
          message: action === "setujui" ? "Perusahaan mitra berhasil disetujui!" : "Pengajuan mitra ditolak.",
        })
        setSelectedItem(null)
        setShowTolakInput(false)
        setCatatanTolak("")
        await loadData()
      } else {
        setNotification({ type: "error", message: result.error || "Gagal memproses pengajuan." })
      }
    } catch {
      setNotification({ type: "error", message: "Terjadi kesalahan jaringan." })
    } finally {
      setActionLoading(null)
      setTimeout(() => setNotification(null), 4000)
    }
  }

  // Summary counts
  const countPending = antrian.length
  const countDisetujui = allMitra.filter((m) => m.status === "disetujui").length
  const countDitolak = allMitra.filter((m) => m.status === "ditolak").length

  // Filtered Mitra
  const filteredMitra = allMitra.filter((m) => {
    const matchStatus = tab === "all" || m.status === tab
    const matchSearch =
      m.namaPerusahaan.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.namaKontak.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.bidang && m.bidang.toLowerCase().includes(searchQuery.toLowerCase()))
    return matchStatus && matchSearch
  })

  const tutupModal = () => {
    setSelectedItem(null)
    setShowTolakInput(false)
    setCatatanTolak("")
  }

  return (
    <AdminLayout>
      <PageHeader
        title="BKK & Mitra"
        description="Verifikasi akun perusahaan dan daftar semua mitra industri."
        actions={
          <Link href="/mitra/daftar" target="_blank" className={BTN_SECONDARY}>Lihat Formulir Pendaftaran</Link>
        }
      />

      {notification && !selectedItem && (
        <Notice tone={notification.type === "success" ? "ok" : "error"}>{notification.message}</Notice>
      )}

      <div className="space-y-5">
        <Tabs
          label="Filter mitra"
          value={tab}
          onChange={setTab}
          options={[
            { value: "antrian", label: "Menunggu verifikasi", count: countPending },
            { value: "disetujui", label: "Disetujui", count: countDisetujui },
            { value: "ditolak", label: "Ditolak", count: countDitolak },
            { value: "all", label: "Semua", count: allMitra.length },
          ]}
        />

        {tab !== "antrian" && (
          <input
            type="search"
            aria-label="Cari perusahaan, narahubung, atau email"
            placeholder="Cari perusahaan, narahubung, atau email"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${INPUT} sm:max-w-sm`}
          />
        )}

        {loading ? (
          <Loading />
        ) : tab === "antrian" ? (
          antrian.length === 0 ? (
            <div className={CARD}>
              <EmptyState
                title="Tidak ada pengajuan menunggu"
                description="Semua pengajuan pendaftaran mitra baru sudah selesai diproses."
              />
            </div>
          ) : (
            <div className={`${CARD} overflow-x-auto`}>
              <table className={TABLE}>
                <thead>
                  <tr>
                    <th className={TH}>Perusahaan</th>
                    <th className={`${TH} hidden sm:table-cell`}>Narahubung</th>
                    <th className={`${TH} hidden lg:table-cell`}>Bidang</th>
                    <th className={`${TH} hidden md:table-cell`}>Dokumen</th>
                    <th className={`${TH} hidden md:table-cell`}>Terdaftar</th>
                    <th className={TH} aria-label="Aksi"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-150">
                  {antrian.map((item) => (
                    <tr key={item.userId}>
                      <td className={`${TD} font-medium text-ink`}>{item.namaPerusahaan}</td>
                      <td className={`${TD} hidden sm:table-cell`}>
                        <p>{item.namaKontak}</p>
                        <Surel>{item.email}</Surel>
                      </td>
                      <td className={`${TD} hidden lg:table-cell`}>{item.bidang || "—"}</td>
                      <td className={`${TD} hidden md:table-cell`}>
                        {item.dokumenUrl ? (
                          <a href={item.dokumenUrl} target="_blank" rel="noreferrer" className={LINK}>Buka</a>
                        ) : (
                          "Tidak ada"
                        )}
                      </td>
                      <td className={`${TD} hidden whitespace-nowrap md:table-cell`}>{formatDate(item.terdaftarPada)}</td>
                      <td className={`${TD} text-right`}>
                        <button type="button" onClick={() => setSelectedItem(item)} className={LINK}>Tinjau</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : filteredMitra.length === 0 ? (
          <div className={CARD}>
            <EmptyState title="Tidak ada mitra yang cocok" description="Coba ubah status atau kata kunci pencarian." />
          </div>
        ) : (
          <div className={`${CARD} overflow-x-auto`}>
            <table className={TABLE}>
              <thead>
                <tr>
                  <th className={TH}>Perusahaan</th>
                  <th className={`${TH} hidden sm:table-cell`}>Narahubung</th>
                  <th className={`${TH} hidden lg:table-cell`}>Bidang</th>
                  <th className={`${TH} hidden sm:table-cell`}>Status</th>
                  <th className={`${TH} hidden md:table-cell`}>Tanggal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-150">
                {filteredMitra.map((m) => (
                  <tr key={m.userId}>
                    <td className={TD}>
                      <p className="font-medium text-ink">{m.namaPerusahaan}</p>
                      {m.catatanVerifikasi && <p className="text-ink-600">Alasan: {m.catatanVerifikasi}</p>}
                      <div className="sm:hidden"><Surel>{m.email}</Surel></div>
                      <div className="mt-1 sm:hidden">
                        <Status tone={STATUS_MITRA[m.status].tone}>{STATUS_MITRA[m.status].label}</Status>
                      </div>
                    </td>
                    <td className={`${TD} hidden sm:table-cell`}>
                      <p>{m.namaKontak}</p>
                      <Surel>{m.email}</Surel>
                    </td>
                    <td className={`${TD} hidden lg:table-cell`}>{m.bidang || "—"}</td>
                    <td className={`${TD} hidden sm:table-cell`}>
                      <Status tone={STATUS_MITRA[m.status].tone}>{STATUS_MITRA[m.status].label}</Status>
                    </td>
                    <td className={`${TD} hidden whitespace-nowrap md:table-cell`}>
                      {formatDate(m.verifiedAt ?? m.terdaftarPada)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedItem && (
        <Modal
          title={selectedItem.namaPerusahaan}
          onClose={tutupModal}
          footer={
            showTolakInput ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setShowTolakInput(false)
                    setCatatanTolak("")
                  }}
                  className={BTN_SECONDARY}
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={actionLoading !== null || catatanTolak.trim().length < 10}
                  onClick={() => handleAction(selectedItem.userId, "tolak", catatanTolak)}
                  className={BTN_DANGER}
                >
                  {actionLoading ? "Memproses…" : "Konfirmasi Tolak"}
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={tutupModal} className={`${BTN_SECONDARY} mr-auto`}>Tutup</button>
                <button type="button" onClick={() => setShowTolakInput(true)} className={BTN_DANGER}>Tolak</button>
                <button
                  type="button"
                  disabled={actionLoading !== null}
                  onClick={() => handleAction(selectedItem.userId, "setujui")}
                  className={BTN_PRIMARY}
                >
                  {actionLoading ? "Memproses…" : "Setujui"}
                </button>
              </>
            )
          }
        >
          <DataList
            items={[
              ["Narahubung", selectedItem.namaKontak],
              ["Email", selectedItem.email],
              ["Bidang usaha", selectedItem.bidang],
              ["Tanggal daftar", formatDate(selectedItem.terdaftarPada)],
              ["Dokumen legalitas", selectedItem.dokumenUrl ? (
                <a key="dok" href={selectedItem.dokumenUrl} target="_blank" rel="noreferrer" className={LINK}>
                  Lihat dokumen
                </a>
              ) : "Tidak ada dokumen diunggah"],
            ]}
          />

          {notification?.type === "error" && <Notice tone="error">{notification.message}</Notice>}

          {showTolakInput && (
            <div>
              <label htmlFor="alasan-tolak" className={LABEL}>Alasan penolakan (wajib)</label>
              <textarea
                id="alasan-tolak"
                autoFocus
                rows={3}
                value={catatanTolak}
                onChange={(e) => setCatatanTolak(e.target.value)}
                className={INPUT}
              />
              <p className="mt-1 text-xs text-ink-600">{catatanTolak.trim().length} dari minimal 10 karakter</p>
            </div>
          )}
        </Modal>
      )}
    </AdminLayout>
  )
}
