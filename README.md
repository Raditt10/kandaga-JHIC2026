<p align="center">
  <img src=".github/banner.webp" alt="Kandaga, etalase karya siswa SMKN 13 Bandung" width="100%">
</p>

<p align="center">
  <a href="#tampilan">Tampilan</a> ·
  <a href="#cara-kerja">Cara kerja</a> ·
  <a href="#peran-pengguna">Peran pengguna</a> ·
  <a href="#menjalankan-di-komputer">Menjalankan</a> ·
  <a href="#konfigurasi">Konfigurasi</a> ·
  <a href="#tim">Tim</a>
</p>

# Kandaga

Kandaga adalah portofolio resmi karya siswa SMKN 13 Bandung. Setiap karya ditinjau guru sebelum tampil di galeri, lalu perusahaan dapat menjangkau siswanya melalui Bursa Kerja Khusus (BKK).

Karya siswa SMK sering berakhir sebagai berkas yang tercecer dan sulit ditemukan pihak luar. Kandaga mengumpulkannya di satu tempat untuk tiga program keahlian: Rekayasa Perangkat Lunak (RPL), Teknik Komputer dan Jaringan (TKJ), serta Kimia Analisis.

Dibuat oleh Tim Ijin Tampil untuk JHIC 2026.

## Tampilan

<table>
  <tr>
    <td width="50%" valign="top">
      <img src=".github/tampilan-galeri.webp" alt="Halaman galeri berisi kartu karya siswa yang sudah diverifikasi"><br>
      <b>Galeri publik</b><br>
      Hanya karya yang lolos kurasi yang tampil di sini.
    </td>
    <td width="50%" valign="top">
      <img src=".github/tampilan-jurusan.webp" alt="Halaman jurusan Rekayasa Perangkat Lunak"><br>
      <b>Halaman jurusan</b><br>
      Profil program keahlian beserta karya siswanya.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src=".github/tampilan-kurasi.webp" alt="Dashboard kurasi berisi tabel karya dan statusnya"><br>
      <b>Kurasi karya</b><br>
      Status, pembimbing, dan nilai setiap karya dalam satu tabel.
    </td>
    <td width="50%" valign="top">
      <img src=".github/tampilan-katalog.webp" alt="Katalog karya di dashboard perusahaan dengan tombol Ajukan Minat"><br>
      <b>Katalog perusahaan</b><br>
      Mitra mencari karya, menyimpannya, dan mengajukan minat.
    </td>
  </tr>
</table>

Semua halaman menyesuaikan layar HP, tablet, dan desktop.

<p align="center">
  <img src=".github/tampilan-hp.webp" alt="Beranda, menu, galeri, dan dashboard siswa di layar HP" width="100%">
</p>

<sub>Tangkapan layar memakai data contoh.</sub>

## Cara kerja

1. **Unggah.** Siswa mengirim karya beserta foto, deskripsi, dan alat yang dipakai. Karya belum tampil di galeri.
2. **Kurasi.** Guru menyetujui, meminta revisi, atau menolak. Permintaan revisi dan penolakan wajib disertai catatan.
3. **Tayang.** Karya yang disetujui masuk ke galeri publik. Guru dapat menambahkan badge apresiasi.
4. **Terhubung.** Perusahaan yang sudah diverifikasi mengajukan minat magang atau rekrutmen. BKK meninjaunya, lalu meneruskannya ke siswa.

Perusahaan tidak menghubungi siswa secara langsung. Alur lengkapnya ada di [`docs/alur/alurKarya.md`](docs/alur/alurKarya.md).

## Peran pengguna

| Peran | Yang dapat dilakukan |
|-------|----------------------|
| Siswa | Mengunggah dan memperbaiki karya, memantau hasil kurasi, dan melamar magang lewat BKK. |
| Guru | Meninjau karya jurusannya serta memberi nilai, catatan, dan badge. |
| BKK | Memverifikasi perusahaan, meninjau permintaan kontak, membuka lowongan magang, dan mengelola mitra. |
| Perusahaan | Mencari dan menyimpan karya, mengajukan minat, dan memantau riwayat permintaan. |
| Admin | Mengelola pengguna, kurasi karya, dan pendaftaran mitra, serta memantau tren karya. |

Pengunjung tanpa akun dapat melihat galeri dan halaman jurusan, serta bertanya ke KALA, asisten obrolan seputar sekolah dan Kandaga.

## Teknologi

| Bagian | Teknologi |
|--------|-----------|
| Aplikasi | Next.js 16 (App Router), React 19, TypeScript |
| Tampilan | Tailwind CSS 4, Motion, GSAP, Lenis |
| Data | PostgreSQL, Prisma 6, Redis (opsional) |
| Login | NextAuth.js 4 dengan kata sandi, Google, atau GitHub |
| Lainnya | Socket.IO, Google Gemini, Nodemailer |

## Menjalankan di komputer

Siapkan Node.js 20.9 atau lebih baru dan satu database PostgreSQL kosong.

```bash
git clone --depth 1 https://github.com/Raditt10/kandaga-JHIC2026.git
cd kandaga-JHIC2026
npm install
```

Buat file `.env` di folder proyek:

```env
DATABASE_URL="postgresql://USER:KATA_SANDI@localhost:5432/kandaga"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="hasil dari: openssl rand -base64 32"
```

Siapkan database, lalu jalankan:

```bash
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

> [!WARNING]
> `npm run db:seed` menghapus seluruh isi database sebelum mengisi data contoh. Jangan menjalankannya di server.

### Akun contoh

Semua akun memakai kata sandi `password123` dan hanya untuk pengembangan lokal.

| Peran | Email |
|-------|-------|
| Siswa | `siswa@smkn13bdg.sch.id` |
| Guru | `guru@smkn13bdg.sch.id` |
| BKK | `bkk@smkn13bdg.sch.id` |
| Perusahaan | `hr@mitrainovasi.co.id` |
| Admin | `admin@smkn13bdg.sch.id` |

## Konfigurasi

Tiga variabel di contoh `.env` di atas wajib diisi. Selebihnya opsional:

| Variabel | Kegunaan |
|----------|----------|
| `NEXT_PUBLIC_SITE_URL` | Alamat publik untuk metadata, sitemap, dan robots. Isi saat aplikasi sudah online. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Verifikasi email dan reset kata sandi. Tanpa ini, keduanya nonaktif. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Login dengan Google. |
| `GITHUB_ID`, `GITHUB_SECRET` | Login dengan GitHub. |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Jawaban KALA. Tanpa ini, KALA memakai jawaban bawaan. |
| `REDIS_URL` | Cache. Tanpa Redis, cache disimpan di memori. |
| `PORT`, `HOSTNAME` | Dipakai `npm start`. Bawaannya `30000` dan `0.0.0.0`. |

## Menjalankan di server

```bash
npm run build
PORT=3000 npm start
```

`npm start` menjalankan `server.js`, yang melayani Next.js dan Socket.IO dalam satu proses.

Di server, isi `NEXTAUTH_SECRET` dengan nilai acak yang baru. Nilai ini melindungi sesi login semua akun.

## Struktur folder

```text
src/app/          Halaman dan API, dikelompokkan per peran
src/components/   Komponen tampilan
src/lib/          Login, database, cache, email, dan fungsi bersama
src/proxy.ts      Pembatas akses halaman per peran
prisma/           Skema, migrasi, dan data contoh
public/           Gambar dan aset statis
docs/             Dokumentasi
server.js         Server produksi
```

## Dokumentasi

- [Alur unggah, kurasi, dan tayang karya](docs/alur/alurKarya.md)
- [Audit sebelum deploy](docs/audit-pra-deploy.md)
- [Isi pitch deck](docs/deck/isi-pitch-deck-kandaga.md)

## Tim

Tim Ijin Tampil, SMKN 13 Bandung: Raffaditya S., M. Dzakwan M.A., Abdurraffa M.A., Sakinah Q.D., dan Dean S.S.

## Lisensi

[MIT](LICENSE)
