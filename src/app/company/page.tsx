"use client";

/**
 * /company — Dashboard utama mitra perusahaan.
 *
 * Heading outline:
 *   h1: "Dashboard Mitra"
 *     h2: "Permintaan terakhir", "Alur pengajuan"
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import CompanyLayout from "@/components/company/CompanyLayout";
import { BTN_PRIMARY, CARD, H2, LINK, Loading, PageHeader, StatStrip, Status } from "@/components/dashboard/kit";
import { STATUS_MINAT, TUJUAN_MINAT } from "@/lib/status-minat";

type Permintaan = {
  id: string;
  status: string;
  tujuan: string;
  createdAt: string;
  karya: { title: string; siswaNama: string };
};

const ALUR = [
  "Simpan karya yang menarik dari katalog.",
  "Ajukan minat beserta tujuan dan pesan untuk BKK.",
  "BKK meninjau, dan bisa meminta klarifikasi.",
  "Jika diteruskan, siswa dan guru pembimbing dihubungi.",
];

export default function CompanyDashboardPage() {
  const [katalog, setKatalog]       = useState<number | null>(null);
  const [tersimpan, setTersimpan]   = useState<number | null>(null);
  const [permintaan, setPermintaan] = useState<Permintaan[]>([]);
  const [memuat, setMemuat]         = useState(true);

  useEffect(() => {
    let aktif = true;
    const ambil = (url: string) =>
      fetch(url, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

    Promise.all([
      ambil("/api/company/katalog?pageSize=1"),
      ambil("/api/company/bookmark"),
      ambil("/api/company/minat"),
    ]).then(([k, b, m]) => {
      if (!aktif) return;
      setKatalog(k?.pagination?.total ?? null);
      setTersimpan(b?.total ?? null);
      setPermintaan(m?.items ?? []);
      setMemuat(false);
    });
    return () => { aktif = false; };
  }, []);

  const angka = (n: number | null) => n?.toLocaleString("id-ID") ?? "—";

  return (
    <CompanyLayout>

      <PageHeader
        title="Dashboard"
        description="Cari karya siswa SMKN 13 Bandung dan ajukan minat magang, rekrutmen, atau kolaborasi melalui BKK."
        actions={<Link href="/company/katalog" className={BTN_PRIMARY}>Lihat Katalog</Link>}
      />

      {memuat ? (
        <Loading />
      ) : (
        <>
          <StatStrip
            items={[
              { label: "Karya di katalog", value: angka(katalog), href: "/company/katalog" },
              { label: "Karya tersimpan", value: angka(tersimpan), href: "/company/tersimpan" },
              { label: "Permintaan diajukan", value: angka(permintaan.length), href: "/company/riwayat" },
              {
                label: "Diteruskan BKK",
                value: angka(permintaan.filter((p) => p.status === "diteruskan").length),
                href: "/company/riwayat",
              },
            ]}
          />

          <div className="grid items-start gap-6 lg:grid-cols-3">
            <section className={`${CARD} lg:col-span-2`}>
              <div className="flex items-baseline justify-between gap-4 border-b border-ink-150 px-5 py-4">
                <h2 className={H2}>Permintaan terakhir</h2>
                <Link href="/company/riwayat" className={LINK}>Lihat semua</Link>
              </div>
              {permintaan.length === 0 ? (
                <p className="px-5 py-8 text-sm text-ink-600">
                  Belum ada permintaan. Ajukan minat pertama Anda dari halaman katalog.
                </p>
              ) : (
                <ul className="divide-y divide-ink-150">
                  {permintaan.slice(0, 5).map((p) => {
                    const s = STATUS_MINAT[p.status];
                    return (
                      <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-3.5">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink">{p.karya.title}</p>
                          <p className="text-sm text-ink-600">
                            {p.karya.siswaNama}, {TUJUAN_MINAT[p.tujuan] ?? p.tujuan}
                          </p>
                        </div>
                        <Status tone={s?.tone ?? "netral"}>{s?.label ?? p.status}</Status>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section>
              <h2 className={H2}>Alur pengajuan</h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink-700 marker:text-ink-600">
                {ALUR.map((langkah) => <li key={langkah} className="pl-1">{langkah}</li>)}
              </ol>
            </section>
          </div>
        </>
      )}
    </CompanyLayout>
  );
}
