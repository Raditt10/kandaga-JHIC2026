"use client";

/**
 * /bkk — Dashboard utama Koordinator BKK.
 *
 * Heading outline:
 *   h1: "Dashboard BKK"
 *     h2: "Akun menunggu verifikasi", "Permintaan kontak aktif"
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import BKKLayout from "@/components/bkk/BKKLayout";
import { CARD, H2, LINK, Loading, PageHeader, StatStrip } from "@/components/dashboard/kit";

type Akun = { userId: string; namaPerusahaan: string; bidang: string | null; terdaftarPada: string };
type Kontak = {
  id: string;
  createdAt: string;
  perusahaan: { nama: string };
  karya: { title: string; siswaNama: string };
};

const BARIS = 5;

const tanggal = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

function Antrian({
  judul,
  href,
  kosong,
  baris,
}: {
  judul: string;
  href: string;
  kosong: string;
  baris: { id: string; utama: string; kedua: string; waktu: string }[];
}) {
  return (
    <section className={CARD}>
      <div className="flex items-baseline justify-between gap-4 border-b border-ink-150 px-5 py-4">
        <h2 className={H2}>{judul}</h2>
        <Link href={href} className={`${LINK} shrink-0`}>Buka antrian</Link>
      </div>
      {baris.length === 0 ? (
        <p className="px-5 py-8 text-sm text-ink-600">{kosong}</p>
      ) : (
        <ul className="divide-y divide-ink-150">
          {baris.slice(0, BARIS).map((b) => (
            <li key={b.id} className="flex items-baseline justify-between gap-4 px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-sm sm:truncate font-medium text-ink">{b.utama}</p>
                <p className="text-sm sm:truncate text-ink-600">{b.kedua}</p>
              </div>
              <span className="shrink-0 text-sm text-ink-600">{tanggal(b.waktu)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function BKKDashboardPage() {
  const [akun, setAkun]       = useState<Akun[]>([]);
  const [kontak, setKontak]   = useState<Kontak[]>([]);
  const [mitra, setMitra]     = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/bkk/verifikasi").then((r) => r.json()).catch(() => ({})),
      // status "aktif" = permintaan yang masih menunggu tindakan BKK
      fetch("/api/bkk/kontak?status=aktif").then((r) => r.json()).catch(() => ({})),
      fetch("/api/bkk/mitra").then((r) => r.json()).catch(() => ({})),
    ])
      .then(([v, k, m]) => {
        setAkun(v.items ?? []);
        setKontak(k.items ?? []);
        setMitra(m.summary?.semua ?? 0);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <BKKLayout>
      <PageHeader
        title="Dashboard"
        description="Pengajuan akun mitra dan permintaan kontak yang menunggu keputusan Anda."
      />

      {loading ? (
        <Loading />
      ) : (
        <>
          <StatStrip
            items={[
              { label: "Akun menunggu verifikasi", value: akun.length, href: "/bkk/verifikasi" },
              { label: "Permintaan kontak aktif", value: kontak.length, href: "/bkk/kontak" },
              { label: "Mitra terdaftar", value: mitra, href: "/bkk/mitra" },
            ]}
          />

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Antrian
              judul="Akun menunggu verifikasi"
              href="/bkk/verifikasi"
              kosong="Tidak ada pengajuan akun baru."
              baris={akun.map((a) => ({
                id: a.userId, utama: a.namaPerusahaan, kedua: a.bidang ?? "Bidang belum diisi", waktu: a.terdaftarPada,
              }))}
            />
            <Antrian
              judul="Permintaan kontak aktif"
              href="/bkk/kontak"
              kosong="Tidak ada permintaan kontak yang menunggu."
              baris={kontak.map((k) => ({
                id: k.id, utama: k.perusahaan.nama, kedua: `${k.karya.title}, ${k.karya.siswaNama}`, waktu: k.createdAt,
              }))}
            />
          </div>
        </>
      )}
    </BKKLayout>
  );
}
