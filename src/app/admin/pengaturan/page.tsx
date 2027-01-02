"use client"

import { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import AdminLayout from "@/components/admin/AdminLayout"
import { Loading } from "@/components/dashboard/kit"
import AccountSettings from "@/components/settings/AccountSettings"
import AdminProfileView from "@/components/profile/AdminProfileView"

function Isi() {
  return useSearchParams().get("tab") === "profil" ? <AdminProfileView /> : <AccountSettings />
}

export default function AdminPengaturanPage() {
  return (
    <AdminLayout>
      <Suspense fallback={<Loading />}>
        <Isi />
      </Suspense>
    </AdminLayout>
  )
}
