<div align="center">

<img src="./.github/banner.svg" alt="Kandaga banner" width="100%" />

**Etalase digital untuk memamerkan karya siswa SMKN 13 Bandung yang sudah dikurasi, dan menghubungkannya dengan industri lewat BKK.**

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-20232A?style=flat&logo=react&logoColor=61DAFB)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=flat&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=flat&logo=prisma&logoColor=white)](https://www.prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Project kompetisi **JHIC 2026** · **Tim Ijin Tampil** · SMKN 13 Bandung

</div>

---

## Daftar Isi

- [Tentang Project](#tentang-project)
- [Preview](#preview)
- [Peran Pengguna](#peran-pengguna)
- [Fitur Utama](#fitur-utama)
- [Alur Inti](#alur-inti)
- [Tech Stack](#tech-stack)
- [Struktur Project](#struktur-project)
- [Memulai](#memulai)
- [Environment Variables](#environment-variables)
- [Scripts](#scripts)
- [Deployment](#deployment)
- [Dokumentasi](#dokumentasi)
- [Tim](#tim)
- [Lisensi](#lisensi)

## Tentang Project

Karya siswa SMK sering berakhir sebagai berkas yang tercecer dan sulit ditemukan oleh pihak luar. **Kandaga** mengubahnya menjadi portofolio resmi yang dikurasi sekolah dan dapat ditelusuri oleh industri.

- **Siswa** mendapat ruang publikasi yang diakui sekolah.
- **Guru pembimbing** mendapat alur kurasi yang tercatat.
- **Perusahaan mitra** mendapat jalur resmi menuju talenta terverifikasi melalui Bursa Kerja Khusus (BKK).

Platform ini mencakup tiga program keahlian: **Rekayasa Perangkat Lunak (RPL)**, **Teknik Komputer & Jaringan (TKJ)**, dan **Kimia Analisis**.

## Preview

<div align="center">

<img src="./.github/preview.svg" alt="Preview: Landing Page, Halaman Jurusan, Masuk, dan Kemitraan BKK" width="100%" />

</div>

## Peran Pengguna

| Peran | Akses Utama |
|-------|-------------|
| **Siswa** | Mengunggah karya, mengelola portofolio dan profil, memantau status kurasi. |
| **Guru** | Meninjau antrean karya jurusannya, menyetujui atau menolak dengan catatan, memberi badge. |
| **BKK** | Memverifikasi perusahaan mitra dan meneruskan minat perusahaan ke siswa dan guru. |
| **Perusahaan** | Menelusuri katalog karya, menyimpan karya, dan mengirim minat rekrutmen atau PKL. |
| **Admin** | Mengelola pengguna, moderasi konten, pendaftaran mitra, tren karya, dan pengaturan sistem. |

## Fitur Utama

| Fitur | Deskripsi |
|-------|-----------|
| **Galeri Karya Terverifikasi** | Hanya karya yang lolos kurasi guru yang tampil di galeri publik, lengkap dengan media, fitur utama, dan tools yang dipakai. |
| **Halaman Jurusan** | Profil tiap program keahlian beserta karya siswanya. |
| **Kemitraan BKK** | Alur lima langkah: daftar akun perusahaan → verifikasi BKK → akses katalog → kirim minat → BKK meneruskan ke siswa dan guru. |
| **Badge Apresiasi** | Lapisan penghargaan terpisah dari persetujuan, misalnya *Terpilih*, *Unggulan*, *Juara Lomba*, dan *Diminati Industri*. |
| **Notifikasi Real-Time** | Pembaruan status kurasi dan profil dikirim lewat Socket.IO. |
| **Asisten AI** | Chat widget berbasis Google Gemini yang menjawab pertanyaan seputar sekolah dan platform, dengan jawaban cadangan lokal bila API tidak tersedia. |
| **Login Fleksibel** | Email dan kata sandi (bcryptjs), atau OAuth Google dan GitHub lewat NextAuth. |
| **Caching** | Halaman publik memakai ISR, dan data yang sering diakses di-cache di Redis. |

## Alur Inti

Seluruh fitur lain bergantung pada alur kurasi karya berikut:

```text
Siswa unggah karya ─▶ status: pending (belum tampil di galeri)
                          │
              Guru jurusan meninjau antrean
                 ┌────────┴────────┐
             Disetujui          Ditolak + catatan
                 │                  │
      Tampil di galeri publik   Siswa revisi & kirim ulang
                 │
     (opsional) Guru / BKK memberi badge
```

Detail lengkap ada di [`docs/alur/alurKarya.md`](docs/alur/alurKarya.md).

## Tech Stack

| Layer | Teknologi |
|-------|-----------|
| Framework | Next.js 16 (App Router), React 19 |
| Bahasa | TypeScript 5 |
| Styling | Tailwind CSS 4 |
| Animasi | Motion, GSAP, Lenis |
| Autentikasi | NextAuth.js v4, bcryptjs |
| Database | PostgreSQL + Prisma ORM 6 |
| Cache | Redis (ioredis) |
| Real-time | Socket.IO |
| AI | Google Gemini (`@google/genai`) |
| Server | Custom Node server (`server.js`) dengan PM2 |

## Struktur Project

```text
kandaga/
├── src/
│   ├── app/
│   │   ├── admin/          # Dashboard admin
│   │   ├── bkk/            # Dashboard koordinator BKK
│   │   ├── company/        # Dashboard perusahaan mitra
│   │   ├── student/        # Dashboard siswa
│   │   ├── teacher/        # Dashboard guru
│   │   ├── mitra/          # Pendaftaran & info kemitraan
│   │   ├── gallery/        # Galeri karya publik
│   │   ├── jurusan/        # Halaman program keahlian
│   │   ├── siswa/          # Profil publik siswa
│   │   ├── auth/           # Login & registrasi
│   │   └── api/            # Route handler REST
│   ├── components/         # Komponen UI per domain
│   ├── lib/                # Auth, Prisma, Redis, Socket, util
│   ├── data/               # Data statis
│   └── types/              # Tipe TypeScript
├── prisma/
│   ├── schema.prisma       # Skema database (19 model)
│   ├── migrations/         # Riwayat migrasi
│   └── seed*.ts            # Data demo
├── public/                 # Aset statis
├── scripts/                # Utilitas pengelolaan akun & cache
├── docs/                   # Dokumentasi alur & pitch deck
└── server.js               # Server produksi Next.js + Socket.IO
```

## Memulai

### Prasyarat

- Node.js 20 atau lebih baru
- PostgreSQL
- Redis (opsional, untuk caching)

### Instalasi

1. **Clone repository**

   ```bash
   git clone https://github.com/Raditt10/Kandaga-JHIC2026.git
   cd Kandaga-JHIC2026
   ```

2. **Install dependensi**

   ```bash
   npm install
   ```

3. **Buat file `.env`** di root project dan isi variabel pada bagian [Environment Variables](#environment-variables).

4. **Siapkan database**

   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```

5. **Jalankan server development**

   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000).

### Akun Demo

Setelah seeding, akun berikut tersedia dengan kata sandi `password123`:

| Peran | Email |
|-------|-------|
| Siswa | `siswa@smkn13bdg.sch.id` |
| Guru | `guru@smkn13bdg.sch.id` |
| BKK | `bkk@smkn13bdg.sch.id` |
| Admin | `admin@smkn13bdg.sch.id` |
| Perusahaan | `hr@mitrainovasi.co.id` |

> Akun ini hanya untuk pengembangan lokal. Jangan jalankan seed di server produksi.

## Environment Variables

| Variabel | Wajib | Keterangan |
|----------|:-----:|------------|
| `DATABASE_URL` | Ya | Connection string PostgreSQL. |
| `NEXTAUTH_URL` | Ya | URL dasar aplikasi, misalnya `http://localhost:3000`. |
| `NEXTAUTH_SECRET` | Ya | Secret untuk menandatangani sesi NextAuth. |
| `NEXT_PUBLIC_SITE_URL` | Produksi | URL publik untuk metadata, sitemap, dan robots. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Tidak | Login dengan Google. |
| `GITHUB_ID` / `GITHUB_SECRET` | Tidak | Login dengan GitHub. |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | Tidak | Asisten AI. Tanpa ini, chat memakai jawaban lokal. |
| `REDIS_URL` | Tidak | Bawaan `redis://127.0.0.1:6379`. |
| `PORT` / `HOSTNAME` | Tidak | Dipakai `server.js` saat produksi. |

## Scripts

| Perintah | Fungsi |
|----------|--------|
| `npm run dev` | Server development |
| `npm run build` | Build produksi (webpack) |
| `npm start` | Jalankan server produksi lewat `server.js` |
| `npm run lint` | Cek kode dengan ESLint |
| `npm run db:seed` | Isi database dengan data demo |

## Deployment

Aplikasi berjalan di satu VPS dengan custom server `server.js`, yang menggabungkan Next.js dan Socket.IO dalam satu proses dan kompatibel dengan PM2.

```bash
npm run build
PORT=3000 npm start
```

> `next.config.ts` membatasi build ke satu worker (`cpus: 1`) agar hemat memori. Pada VPS dengan RAM 4 GB, pastikan swap cukup supaya build tidak dihentikan oleh OOM killer.

## Dokumentasi

- [`docs/alur/alurKarya.md`](docs/alur/alurKarya.md) — alur unggah, kurasi, dan tayang karya
- [`docs/audit-pra-deploy.md`](docs/audit-pra-deploy.md) — audit sebelum deploy
- [`docs/deck/isi-pitch-deck-kandaga.md`](docs/deck/isi-pitch-deck-kandaga.md) — isi pitch deck beserta data terukur

## Tim

**Tim Ijin Tampil** - SMKN 13 Bandung

| Anggota |
|---------|
| Raffaditya S. |
| M. Dzakwan M.A. |
| Abdurraffa M.A. |
| Sakinah Q.D. |
| Dean S.S. |

## Lisensi

Didistribusikan di bawah lisensi MIT. Lihat [LICENSE](LICENSE) untuk detail.

<div align="center">
<sub>Dibuat untuk JHIC 2026.</sub>
</div>
