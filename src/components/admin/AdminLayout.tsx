"use client"

/**
 * AdminLayout — chrome dashboard Administrator.
 *
 * Seluruh struktur visual admin (sidebar terang yang bisa dilipat, header
 * pencarian, kartu identitas pengguna, token Kandaga `ink` + `primary`) ada di
 * `DashboardShell` supaya dipakai bersama dashboard Siswa, Guru, Perusahaan,
 * dan BKK. File ini hanya mendefinisikan DAFTAR MENU khas administrator.
 *
 * Daftar menu diselaraskan dengan hasil merge branch `admin-section`:
 * halaman Audit Log dihapus di sana dan digantikan halaman Pengaturan,
 * ditambah Trend Karya dan Pendaftaran Mitra.
 *
 * Halaman BLUD dan tab "Pengaturan Sistem" sengaja tidak ditautkan: isinya
 * masih data contoh dan tombol simpannya belum menyimpan apa pun.
 */

import React, { createContext, useContext } from "react"
import {
  Briefcase,
  FileCheck2,
  LayoutDashboard,
  Settings,
  TrendingUp,
  Users,
} from "lucide-react"
import DashboardShell, {
  type ShellNavItem,
} from "@/components/dashboard/DashboardShell"

const AdminLayoutContext = createContext(false)

export default function AdminLayout({
  children,
  initialCollapsed,
}: {
  children: React.ReactNode
  initialCollapsed?: boolean
}) {
  const isNested = useContext(AdminLayoutContext)
  if (isNested) {
    return <>{children}</>
  }
  const navItems: ShellNavItem[] = [
    {
      key: "dashboard",
      label: "Dashboard",
      href: "/admin/dashboard",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      key: "moderasi",
      label: "Kurasi Karya",
      href: "/admin/moderasi",
      icon: FileCheck2,
    },
    {
      key: "trend-karya",
      label: "Trend Karya",
      href: "/admin/trend-karya",
      icon: TrendingUp,
    },
    {
      key: "bkk",
      label: "BKK & Mitra",
      href: "/admin/bkk",
      icon: Briefcase,
    },
    {
      key: "pengguna",
      label: "Kelola Pengguna",
      href: "/admin/pengguna",
      icon: Users,
    },
  ]

  const settingsItems: ShellNavItem[] = [
    {
      key: "pengaturan",
      label: "Pengaturan",
      href: "/admin/pengaturan?tab=akun",
      icon: Settings,
    },
  ]

  return (
    <AdminLayoutContext.Provider value={true}>
      <DashboardShell
        brandHref="/admin/dashboard"
        initialCollapsed={initialCollapsed}
        navItems={navItems}
        settingsItems={settingsItems}
        profileHref="/admin/profil"
        roleLabel="Administrator"
        searchPlaceholder="Cari karya siswa, pengguna, atau audit log..."
      >
        {children}
      </DashboardShell>
    </AdminLayoutContext.Provider>
  )
}
