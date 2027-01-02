"use client"

import { SessionProvider, useSession } from "next-auth/react"
import { usePathname, useRouter } from "next/navigation"
import React, { useEffect } from "react"

const HALAMAN_LOGIN = /^\/(student|teacher|company|bkk|admin)(\/|$)/

/** Sesi bisa berakhir saat dashboard dibuka, mis. kata sandi diganti dari perangkat lain. */
function KeluarBilaSesiBerakhir() {
  const { status } = useSession()
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    if (status === "unauthenticated" && HALAMAN_LOGIN.test(pathname)) router.replace("/auth/login")
  }, [status, pathname, router])

  return null
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider refetchOnWindowFocus={false}>
      <KeluarBilaSesiBerakhir />
      {children}
    </SessionProvider>
  )
}
