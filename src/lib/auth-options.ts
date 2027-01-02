/**
 * Konfigurasi NextAuth.
 *
 * SENGAJA dipisah dari `@/lib/auth`, bukan digabung ke sana seperti di branch
 * den_gallery. Alasannya: `@/lib/auth` diimpor oleh `login/page.tsx` dan
 * `register/page.tsx` yang keduanya komponen client (untuk `getDashboardUrl`).
 * Kalau konfigurasi ini ikut masuk ke file itu, Prisma + bcryptjs akan ikut
 * ter-bundle ke sisi client.
 *
 * Dipakai oleh:
 *   - src/app/api/auth/[...nextauth]/route.ts  (handler HTTP)
 *   - src/app/api/student/projects/route.ts    (getServerSession)
 *   - src/app/api/student/projects/[id]/route.ts
 */

import { cookies } from "next/headers"
import { NextAuthOptions, getServerSession } from "next-auth"
import GoogleProvider, { type GoogleProfile } from "next-auth/providers/google"
import GithubProvider from "next-auth/providers/github"
import CredentialsProvider from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import prisma from "@/lib/prisma"
import { EMAIL_BELUM_VERIFIKASI, getDashboardUrl, normalizeRole } from "@/lib/auth"
import { audit } from "@/lib/activity"

/**
 * Penanda "login Google berikutnya untuk menautkan, bukan untuk masuk". Isinya id
 * pengguna yang menekan tombol Tautkan, supaya penanda yang tertinggal di komputer
 * bersama tidak menautkan Google orang berikutnya ke akun itu.
 */
export const GOOGLE_LINK_COOKIE = { name: "kandaga_tautkan_google", path: "/api/auth" }

async function tautkanGoogle(userId: string, email: string): Promise<"ok" | "dipakai" | "gagal"> {
  try {
    const dipakai = await prisma.users.findFirst({
      where: { id: { not: userId }, OR: [{ email }, { googleEmail: email }] },
      select: { id: true },
    })
    if (dipakai) return "dipakai"

    await prisma.users.update({ where: { id: userId }, data: { googleEmail: email } })
    await audit({
      userId,
      action: "akun.tautkan_google",
      entity: "users",
      entityId: userId,
      data: { googleEmail: email },
    })
    return "ok"
  } catch (error) {
    console.error("[tautkanGoogle]", error)
    return "gagal"
  }
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET || "kandaga-dev-secret-2026",

  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },

  providers: [
    // ── 1. Credentials (login langsung ke database) ────────────────────
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        identifier: { label: "Username / Email", type: "text" },
        password:   { label: "Password",         type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.identifier || !credentials?.password) {
          throw new Error("Identifier dan password wajib diisi.")
        }

        const identifier = credentials.identifier.trim()

        // Cari user — support login via email ATAU name (kolom `username` di DB)
        const user = await prisma.users.findFirst({
          where: {
            OR: [
              { email: identifier },
              { name:  identifier },
            ],
          },
          // Sertakan profil company untuk cek verificationStatus
          include: { companyProfile: true },
        })

        if (!user) throw new Error("Akun tidak ditemukan.")
        if (user.status !== "aktif") throw new Error("Akun tidak aktif. Hubungi administrator.")

        const isValid = await bcrypt.compare(credentials.password, user.passwordHash)
        if (!isValid) throw new Error("Password salah.")
        if (user.emailPending) throw new Error(EMAIL_BELUM_VERIFIKASI)

        const role = normalizeRole(user.role)

        // Untuk role company, sertakan verificationStatus ke token
        // supaya proxy bisa guard tanpa query DB lagi
        const verificationStatus =
          role === "company"
            ? (user.companyProfile?.verificationStatus ?? "pending")
            : null

        return {
          id:                 user.id,
          name:               user.name,
          username:           user.name,   // kolom `name` = username di DB
          email:              user.email,
          role,
          verificationStatus, // null untuk non-company
        }
      },
    }),

    // ── 2. Google OAuth ────────────────────────────────────────────────
    ...(process.env.GOOGLE_CLIENT_ID
      ? [GoogleProvider({
          clientId:     process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        })]
      : []),

    // ── 3. GitHub OAuth ────────────────────────────────────────────────
    ...(process.env.GITHUB_ID
      ? [GithubProvider({
          clientId:     process.env.GITHUB_ID,
          clientSecret: process.env.GITHUB_SECRET!,
        })]
      : []),
  ],

  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true

      // Alamat Google menentukan akun mana yang dibuka, jadi harus sudah terverifikasi.
      const google = profile as GoogleProfile
      if (!google.email || !google.email_verified) return false

      const jar = await cookies()
      const userId = jar.get(GOOGLE_LINK_COOKIE.name)?.value
      if (!userId) return true
      jar.delete(GOOGLE_LINK_COOKIE)

      const session = await getServerSession(authOptions)
      if (session?.user?.id !== userId) return true

      // Mengembalikan URL membuat NextAuth tidak mengganti sesi yang sedang aktif.
      const hasil = await tautkanGoogle(userId, google.email.toLowerCase())
      const role = normalizeRole(String(session.user.role))
      const halaman = role === "student" || role === "teacher" ? "?tab=pengaturan&" : "/pengaturan?"
      return `${getDashboardUrl(role)}${halaman}google=${hasil}`
    },

    // Simpan id, role, username & status verifikasi ke JWT saat login
    async jwt({ token, user, account, trigger }) {
      const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/

      if (user) {
        const userEmail = (user.email || "").toLowerCase().trim()

        if ((account?.provider === "google" || account?.provider === "github") && userEmail) {
          try {
            const select = { id: true, role: true, email: true, name: true, emailPending: true } as const
            const isGoogle = account.provider === "google"

            // Tautan Google didahulukan: itu dibuktikan lewat Google, sedangkan `email`
            // hanya diketik saat mendaftar.
            let dbUser =
              (isGoogle
                ? await prisma.users.findUnique({ where: { googleEmail: userEmail }, select })
                : null) ?? (await prisma.users.findUnique({ where: { email: userEmail }, select }))

            if (!dbUser) {
              dbUser = await prisma.users.create({
                data: {
                  name: user.name || userEmail.split("@")[0],
                  email: userEmail,
                  googleEmail: isGoogle ? userEmail : null,
                  passwordHash: "",
                  role: "Student",
                  status: "aktif",
                },
                select,
              })
            } else if (isGoogle) {
              // Hanya mengisi yang kosong, supaya tautan pilihan pengguna tidak tertimpa.
              await prisma.users.updateMany({
                where: { id: dbUser.id, googleEmail: null },
                data: { googleEmail: userEmail },
              })
            }

            if (dbUser.emailPending) {
              // Pemilik email baru terbukti sekarang, jadi kata sandi dari pendaftar
              // yang belum terbukti dibatalkan supaya tidak bisa dipakai masuk.
              await prisma.users.update({
                where: { id: dbUser.id },
                data: { emailPending: false, passwordHash: "" },
              })
            }

            token.id = dbUser.id
            token.role = normalizeRole(dbUser.role)
            token.email = dbUser.email
            token.name = dbUser.name
            token.username = dbUser.name

            if (token.role === "company") {
              const comp = await prisma.company.findUnique({
                where: { userId: dbUser.id },
                select: { verificationStatus: true },
              })
              token.verificationStatus = comp?.verificationStatus ?? null
            } else {
              token.verificationStatus = null
            }
            return token
          } catch (err) {
            console.error("OAuth DB sync error:", err)
          }
        }

        token.id                 = user.id
        token.role               = (user as { role?: string }).role ?? "student"
        token.email              = user.email
        token.name               = user.name
        token.username           = ((user as { username?: string }).username ?? user.name) ?? undefined
        token.verificationStatus = (user as { verificationStatus?: string | null }).verificationStatus ?? null
      }

      // `update()` dari client: status verifikasi bisa berubah selama sesi masih aktif.
      if (trigger === "update" && token.role === "company" && token.id) {
        const comp = await prisma.company.findUnique({
          where: { userId: String(token.id) },
          select: { verificationStatus: true },
        })
        token.verificationStatus = comp?.verificationStatus ?? null
      }

      // Self-healing: jika token.id bukan UUID (misal session Google 21 digit yang sudah aktif), perbaiki ke UUID DB
      if (token && token.email && (!token.id || !UUID_REGEX.test(String(token.id)))) {
        try {
          const dbUser = await prisma.users.findFirst({
            where: { email: String(token.email).toLowerCase().trim() },
            select: { id: true, role: true, name: true },
          })
          if (dbUser) {
            token.id = dbUser.id
            token.role = normalizeRole(dbUser.role)
            if (!token.name) token.name = dbUser.name
          }
        } catch (healErr) {
          console.error("JWT token UUID repair error:", healErr)
        }
      }

      return token
    },

    // Ekspos role, username & status verifikasi ke session client
    async session({ session, token }) {
      if (session.user) {
        session.user.id                 = token.id                 as string
        session.user.role               = token.role               as string
        session.user.email              = token.email              as string
        session.user.name               = token.name               as string
        session.user.username           = (token.username as string) || (token.name as string)
        session.user.verificationStatus = token.verificationStatus as string | null
      }
      return session
    },

    async redirect({ url, baseUrl }) {
      if (url.startsWith(baseUrl)) return url
      if (url.startsWith("/"))     return `${baseUrl}${url}`
      return baseUrl
    },
  },

  pages: {
    signIn: "/auth/login",
    error:  "/auth/login",
  },
}
