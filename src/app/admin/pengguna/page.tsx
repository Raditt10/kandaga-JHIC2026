"use client"

import React, { useState, useEffect, useCallback } from "react"
import AdminLayout from "@/components/admin/AdminLayout"
import { EmptyState } from "@/components/ui/EmptyState"
import {
  BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, CARD, INPUT, LABEL, LINK, LINK_NETRAL, Loading, Modal, Notice, PageHeader,
  Pagination, Status, Surel, TABLE, Tabs, TD, TH,
} from "@/components/dashboard/kit"

// ─── Tipe data dari /api/admin/users ────────────────────────────────────────

type ApiUser = {
  id: string
  name: string
  email: string
  role: string
  roleLabel: string
  status: string
  createdAt: string
  majorId: string | null
  major: string | null
  majorFullName: string | null
  nis: string | null
  kelas: string | null
  generation: number | null
  nip: string | null
  companyName: string | null
  companyField: string | null
  verificationStatus: string | null
  verifiedAt: string | null
}

export type MajorOption = {
  id: string
  name: string
  fullName: string
}

type ApiResponse = {
  items: ApiUser[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  counts: Record<string, number>
  majors?: MajorOption[]
}

// ─── Konstanta tampilan ──────────────────────────────────────────────────────

const ROLE_LABELS: Record<string, string> = {
  student: "Siswa",
  teacher: "Guru",
  company: "Mitra",
  bkk: "BKK",
  admin: "Admin",
}

const STATUS_AKUN: Record<string, { label: string; tone: "ok" | "tunggu" | "netral" }> = {
  aktif: { label: "Aktif", tone: "ok" },
  nonaktif: { label: "Nonaktif", tone: "netral" },
  pending: { label: "Menunggu", tone: "tunggu" },
}

const PAGE_SIZE = 15

export default function AdminPenggunaPage() {
  // ── Data & Loading ─────────────────────────────────────────────────────────
  const [users, setUsers] = useState<ApiUser[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({ all: 0 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [majorsList, setMajorsList] = useState<MajorOption[]>([])

  // ── Filters & Pagination ───────────────────────────────────────────────────
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")
  const [page, setPage] = useState(1)

  // ── Modal Edit State ───────────────────────────────────────────────────────
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<ApiUser | null>(null)
  const [formRole, setFormRole] = useState("")
  const [formStatus, setFormStatus] = useState("")
  const [formMajorId, setFormMajorId] = useState("")
  const [formNip, setFormNip] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [editError, setEditError] = useState("")

  // ── Modal Deactivate State ─────────────────────────────────────────────────
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false)
  const [deactivatingUser, setDeactivatingUser] = useState<ApiUser | null>(null)
  const [isDeactivating, setIsDeactivating] = useState(false)

  // ── Toast ──────────────────────────────────────────────────────────────────
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null)

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }

  // ── Debounce search input (300ms) ──────────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [search])

  // ── Fetch users dari API ───────────────────────────────────────────────────
  const fetchUsers = useCallback(async () => {
    setIsLoading(true)
    setFetchError(null)
    try {
      const params = new URLSearchParams({
        role: roleFilter,
        page: String(page),
        pageSize: String(PAGE_SIZE),
      })
      if (debouncedSearch) params.set("q", debouncedSearch)

      const res = await fetch(`/api/admin/users?${params.toString()}`)
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error ?? `HTTP ${res.status}`)
      }
      const data: ApiResponse = await res.json()
      setUsers(data.items)
      setTotal(data.total)
      setTotalPages(data.totalPages)
      setCounts(data.counts)
      if (data.majors && data.majors.length > 0) {
        setMajorsList(data.majors)
      }
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : "Gagal memuat data pengguna.")
    } finally {
      setIsLoading(false)
    }
  }, [roleFilter, page, debouncedSearch])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  // Fetch daftar jurusan jika belum tersedia
  useEffect(() => {
    fetch("/api/majors")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setMajorsList(data)
        }
      })
      .catch(() => {})
  }, [])

  // Reset page when filter changes
  useEffect(() => {
    setPage(1)
  }, [roleFilter])

  // ── Edit Modal ─────────────────────────────────────────────────────────────
  const handleOpenEdit = (user: ApiUser) => {
    setEditingUser(user)
    setFormRole(user.role)
    setFormStatus(user.status)
    setFormNip(user.nip || "")

    // Pre-select major jika user sudah memiliki jurusan
    const matched = majorsList.find(
      (m) =>
        m.id === user.majorId ||
        m.name.toLowerCase() === user.major?.toLowerCase() ||
        m.fullName.toLowerCase() === user.majorFullName?.toLowerCase()
    )
    setFormMajorId(matched?.id || user.majorId || (majorsList[0]?.id ?? ""))
    setEditError("")
    setIsEditModalOpen(true)
  }

  const handleCloseEdit = () => {
    setIsEditModalOpen(false)
    setEditingUser(null)
    setFormMajorId("")
    setFormNip("")
    setEditError("")
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingUser) return

    // Validasi jurusan jika role teacher atau student
    if ((formRole === "teacher" || formRole === "student") && !formMajorId) {
      setEditError("Silakan pilih jurusan terlebih dahulu.")
      return
    }

    const changes: Record<string, string> = {}
    if (formRole !== editingUser.role) changes.role = formRole
    if (formStatus !== editingUser.status) changes.status = formStatus
    if ((formRole === "teacher" || formRole === "student") && formMajorId) {
      changes.majorId = formMajorId
    }
    if (formRole === "teacher" && formNip !== (editingUser.nip || "")) {
      changes.nip = formNip
    }

    if (Object.keys(changes).length === 0) {
      handleCloseEdit()
      return
    }

    setIsSaving(true)
    setEditError("")
    try {
      const res = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      })
      const data = await res.json()
      if (!res.ok) {
        setEditError(data.error ?? "Gagal menyimpan perubahan.")
        return
      }
      showToast(`Akun ${editingUser.name} berhasil diperbarui.`, "success")
      handleCloseEdit()
      fetchUsers()
    } catch {
      setEditError("Terjadi kesalahan jaringan. Coba lagi.")
    } finally {
      setIsSaving(false)
    }
  }

  // ── Deactivate Modal ───────────────────────────────────────────────────────
  const handleOpenDeactivate = (user: ApiUser) => {
    setDeactivatingUser(user)
    setIsDeactivateModalOpen(true)
  }

  const handleCloseDeactivate = () => {
    setIsDeactivateModalOpen(false)
    setDeactivatingUser(null)
  }

  const handleConfirmDeactivate = async () => {
    if (!deactivatingUser) return
    setIsDeactivating(true)
    try {
      const res = await fetch(`/api/admin/users/${deactivatingUser.id}`, {
        method: "DELETE",
      })
      const data = await res.json()
      if (!res.ok) {
        showToast(data.error ?? "Gagal menonaktifkan akun.", "error")
        return
      }
      showToast(data.message ?? `Akun ${deactivatingUser.name} dinonaktifkan.`, "success")
      handleCloseDeactivate()
      fetchUsers()
    } catch {
      showToast("Terjadi kesalahan jaringan. Coba lagi.", "error")
    } finally {
      setIsDeactivating(false)
    }
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  const detail = (u: ApiUser) => {
    const jurusan = u.majorFullName ?? u.major
    if (u.role === "student" && u.nis) return [`NIS ${u.nis}`, u.kelas, jurusan].filter(Boolean).join(", ")
    if (u.role === "teacher" && u.nip) return [`NIP ${u.nip}`, jurusan].filter(Boolean).join(", ")
    if (u.role === "company" && u.companyName)
      return [u.companyName, u.verificationStatus && `verifikasi ${u.verificationStatus}`].filter(Boolean).join(", ")
    return "—"
  }

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <AdminLayout>
      <PageHeader title="Kelola Pengguna" description="Ubah peran, jurusan, dan status akun. Data akun yang dinonaktifkan tetap tersimpan." />

      {toast && <Notice tone={toast.type === "success" ? "ok" : "error"}>{toast.message}</Notice>}

      <div className="space-y-5">
        <Tabs
          label="Filter peran"
          value={roleFilter}
          onChange={setRoleFilter}
          options={[
            { value: "all", label: "Semua", count: counts.all ?? 0 },
            { value: "student", label: "Siswa", count: counts.student ?? 0 },
            { value: "teacher", label: "Guru", count: counts.teacher ?? 0 },
            { value: "company", label: "Mitra", count: counts.company ?? 0 },
            { value: "bkk", label: "BKK", count: counts.bkk ?? 0 },
            { value: "admin", label: "Admin", count: counts.admin ?? 0 },
          ]}
        />

        <input
          type="search"
          aria-label="Cari nama atau email pengguna"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama atau email"
          className={`${INPUT} sm:max-w-sm`}
        />

        {isLoading ? (
          <Loading />
        ) : fetchError ? (
          <Notice tone="error">
            {fetchError}{" "}
            <button type="button" onClick={fetchUsers} className={LINK}>Coba lagi</button>
          </Notice>
        ) : users.length === 0 ? (
          <div className={CARD}>
            <EmptyState title="Tidak ada pengguna yang cocok" description="Coba ubah peran atau kata kunci pencarian." />
          </div>
        ) : (
          <>
            <div className={`${CARD} overflow-x-auto`}>
              <table className={TABLE}>
                <thead>
                  <tr>
                    <th className={TH}>Pengguna</th>
                    <th className={`${TH} hidden sm:table-cell`}>Peran</th>
                    <th className={`${TH} hidden lg:table-cell`}>Keterangan</th>
                    <th className={`${TH} hidden xl:table-cell`}>Terdaftar</th>
                    <th className={`${TH} hidden sm:table-cell`}>Status</th>
                    <th className={TH} aria-label="Aksi"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-150">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className={TD}>
                        <p className="font-medium text-ink">{u.name}</p>
                        <Surel>{u.email}</Surel>
                        <p className="text-ink-600 sm:hidden">{ROLE_LABELS[u.role] ?? u.roleLabel}</p>
                        <div className="mt-1 sm:hidden">
                          <Status tone={STATUS_AKUN[u.status]?.tone ?? "netral"}>
                            {STATUS_AKUN[u.status]?.label ?? u.status}
                          </Status>
                        </div>
                      </td>
                      <td className={`${TD} hidden sm:table-cell`}>{ROLE_LABELS[u.role] ?? u.roleLabel}</td>
                      <td className={`${TD} hidden max-w-xs lg:table-cell`}>{detail(u)}</td>
                      <td className={`${TD} hidden whitespace-nowrap xl:table-cell`}>{formatDate(u.createdAt)}</td>
                      <td className={`${TD} hidden sm:table-cell`}>
                        <Status tone={STATUS_AKUN[u.status]?.tone ?? "netral"}>
                          {STATUS_AKUN[u.status]?.label ?? u.status}
                        </Status>
                      </td>
                      <td className={`${TD} text-right`}>
                        <div className="flex flex-col items-end gap-4 sm:flex-row sm:justify-end">
                          <button type="button" onClick={() => handleOpenEdit(u)} className={LINK}>Ubah</button>
                          {u.status !== "nonaktif" && (
                            <button
                              type="button"
                              onClick={() => handleOpenDeactivate(u)}
                              className={`${LINK_NETRAL} hover:text-rose-600`}
                            >
                              Nonaktifkan
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} info={`${total} pengguna`} />
          </>
        )}
      </div>

      {isEditModalOpen && editingUser && (
        <Modal
          title="Ubah akun"
          onClose={handleCloseEdit}
          footer={
            <>
              <button type="button" onClick={handleCloseEdit} disabled={isSaving} className={BTN_SECONDARY}>Batal</button>
              <button type="submit" form="form-akun" disabled={isSaving} className={BTN_PRIMARY}>
                {isSaving ? "Menyimpan…" : "Simpan Perubahan"}
              </button>
            </>
          }
        >
          <div>
            <p className="text-sm font-medium text-ink">{editingUser.name}</p>
            <p className="[overflow-wrap:anywhere] text-sm text-ink-600">{editingUser.email}</p>
          </div>

          <form id="form-akun" onSubmit={handleSaveEdit} className="space-y-5">
            {editError && <Notice tone="error">{editError}</Notice>}

            <div>
              <label htmlFor="akun-peran" className={LABEL}>Peran</label>
              <select id="akun-peran" value={formRole} onChange={(e) => setFormRole(e.target.value)} className={INPUT}>
                <option value="student">Siswa</option>
                <option value="teacher">Guru pembimbing</option>
                <option value="company">Mitra industri</option>
                <option value="bkk">BKK</option>
                <option value="admin">Administrator</option>
              </select>
            </div>

            {(formRole === "teacher" || formRole === "student") && (
              <div>
                <label htmlFor="akun-jurusan" className={LABEL}>Jurusan</label>
                <select
                  id="akun-jurusan"
                  value={formMajorId}
                  onChange={(e) => setFormMajorId(e.target.value)}
                  required
                  className={INPUT}
                >
                  <option value="" disabled>Pilih jurusan</option>
                  {majorsList.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.name})</option>)}
                </select>
                {formRole === "teacher" && (
                  <p className="mt-1 text-sm text-ink-600">Guru mengurasi karya dari jurusan ini.</p>
                )}
              </div>
            )}

            {formRole === "teacher" && (
              <div>
                <label htmlFor="akun-nip" className={LABEL}>NIP (opsional)</label>
                <input
                  id="akun-nip"
                  type="text"
                  value={formNip}
                  onChange={(e) => setFormNip(e.target.value)}
                  className={INPUT}
                />
              </div>
            )}

            <div>
              <label htmlFor="akun-status" className={LABEL}>Status akun</label>
              <select id="akun-status" value={formStatus} onChange={(e) => setFormStatus(e.target.value)} className={INPUT}>
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
                <option value="pending">Menunggu</option>
              </select>
            </div>
          </form>
        </Modal>
      )}

      {isDeactivateModalOpen && deactivatingUser && (
        <Modal
          title="Nonaktifkan akun?"
          onClose={handleCloseDeactivate}
          footer={
            <>
              <button type="button" onClick={handleCloseDeactivate} disabled={isDeactivating} className={BTN_SECONDARY}>
                Batal
              </button>
              <button type="button" onClick={handleConfirmDeactivate} disabled={isDeactivating} className={BTN_DANGER}>
                {isDeactivating ? "Memproses…" : "Nonaktifkan"}
              </button>
            </>
          }
        >
          <p className="text-sm text-ink-700">
            <strong className="font-semibold text-ink">{deactivatingUser.name}</strong> ({deactivatingUser.email}) tidak
            akan bisa masuk lagi. Data dan karyanya tetap tersimpan, dan akun bisa diaktifkan kembali lewat Ubah.
          </p>
        </Modal>
      )}
    </AdminLayout>
  )
}
