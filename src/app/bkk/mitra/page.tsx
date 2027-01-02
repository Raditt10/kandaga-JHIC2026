"use client";

/**
 * /bkk/mitra — Manajemen Mitra: riwayat semua keputusan verifikasi.
 * Beda dari /bkk/verifikasi (antrian aktif): ini untuk rujukan historis.
 *
 * Heading outline (design-rules §3):
 *   h1: "Manajemen Mitra"
 *     h2: (tidak ada — konten berupa tabel/list)
 *
 * Design-rules:
 * - text-sm minimum pada semua label tabel (§2)
 * - Badge status: token warna semantic pending/success/error (§7)
 * - max-w-[65ch] pada deskripsi (§4)
 */

import { useCallback, useEffect, useState, useTransition } from "react";
import BKKLayout from "@/components/bkk/BKKLayout";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  BTN_SECONDARY, CARD, DataList, INPUT, LINK, Loading, Notice, PageHeader, Quote, Status, Surel, TABLE, Tabs, TD, TH,
} from "@/components/dashboard/kit";

// ── Types ─────────────────────────────────────────────────────────────────

type MitraItem = {
  userId:            string;
  namaKontak:        string;
  email:             string;
  namaPerusahaan:    string;
  bidang:            string | null;
  dokumenUrl:        string | null;
  status:            "pending" | "disetujui" | "ditolak";
  catatanVerifikasi: string | null;
  verifiedBy:        string | null;
  verifiedAt:        string | null;
  terdaftarPada:     string;
};

type Summary = {
  semua:     number;
  pending:   number;
  disetujui: number;
  ditolak:   number;
};

// ── Status badge mapping (design-rules §7 + alurKonfirmasiBKK §4) ─────────

const STATUS_MAP = {
  pending:   { label: "Menunggu",  tone: "tunggu" },
  disetujui: { label: "Disetujui", tone: "ok" },
  ditolak:   { label: "Ditolak",   tone: "tolak" },
} as const;

const FILTER_OPTIONS = [
  { value: "",          label: "Semua",     key: "semua"     },
  { value: "pending",   label: "Menunggu",  key: "pending"   },
  { value: "disetujui", label: "Disetujui", key: "disetujui" },
  { value: "ditolak",   label: "Ditolak",   key: "ditolak"   },
] as const;

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric", month: "short", year: "numeric",
  });
}

// ── Komponen baris detail (expandable) ────────────────────────────────────

function MitraRow({ item }: { item: MitraItem }) {
  const [expanded, setExpanded] = useState(false);
  const statusInfo = STATUS_MAP[item.status];

  return (
    <>
      <tr>
        <td className={TD}>
          <p className="font-medium text-ink">{item.namaPerusahaan}</p>
          <Surel>{item.email}</Surel>
          <p className="text-ink-600 sm:hidden">{[item.namaKontak, item.bidang].filter(Boolean).join(", ")}</p>
          <div className="mt-1 sm:hidden"><Status tone={statusInfo.tone}>{statusInfo.label}</Status></div>
        </td>
        <td className={`${TD} hidden sm:table-cell`}>
          <p>{item.namaKontak}</p>
          {item.bidang && <p className="text-ink-600">{item.bidang}</p>}
        </td>
        <td className={`${TD} hidden sm:table-cell`}>
          <Status tone={statusInfo.tone}>{statusInfo.label}</Status>
        </td>
        <td className={`${TD} hidden whitespace-nowrap md:table-cell`}>{formatDate(item.terdaftarPada)}</td>
        <td className={`${TD} text-right`}>
          <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className={LINK}>
            {expanded ? "Tutup" : "Detail"}
          </button>
        </td>
      </tr>

      {expanded && (
        <tr className="bg-ink-100/40">
          <td colSpan={5} className="space-y-4 px-5 py-4">
            <DataList
              items={[
                ["Dokumen legalitas", item.dokumenUrl ? (
                  <a href={item.dokumenUrl} target="_blank" rel="noopener noreferrer" className={LINK}>Lihat dokumen</a>
                ) : "Tidak ada dokumen"],
                ...(item.verifiedBy
                  ? [[
                      item.status === "disetujui" ? "Disetujui oleh" : "Ditolak oleh",
                      `${item.verifiedBy}${item.verifiedAt ? `, ${formatDate(item.verifiedAt)}` : ""}`,
                    ] as [string, string]]
                  : []),
              ]}
            />
            {item.status === "ditolak" && item.catatanVerifikasi && (
              <Quote label="Catatan penolakan">{item.catatanVerifikasi}</Quote>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

// ── Halaman ───────────────────────────────────────────────────────────────

export default function BKKMitraPage() {
  const [items, setItems]     = useState<MitraItem[]>([]);
  const [summary, setSummary] = useState<Summary>({ semua: 0, pending: 0, disetujui: 0, ditolak: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");
  const [query, setQuery]     = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isPending, startTransition]    = useTransition();

  const fetchMitra = useCallback(async (q: string, s: string) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        ...(q ? { q } : {}),
        ...(s ? { status: s } : {}),
      });
      const res  = await fetch(`/api/bkk/mitra?${params}`);
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Gagal memuat."); return; }
      setItems(data.items);
      setSummary(data.summary);
    } catch {
      setError("Kesalahan koneksi. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMitra("", ""); }, [fetchMitra]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(() => fetchMitra(query, statusFilter));
  };

  const handleFilterChange = (val: string) => {
    startTransition(() => {
      setStatusFilter(val);
      fetchMitra(query, val);
    });
  };

  return (
    <BKKLayout>
      <PageHeader
        title="Manajemen Mitra"
        description="Semua perusahaan yang pernah mendaftar sebagai mitra, beserta keputusan verifikasinya."
      />

      {error && <Notice tone="error">{error}</Notice>}

      <div className="space-y-5">
        <Tabs
          label="Filter status mitra"
          value={statusFilter}
          onChange={handleFilterChange}
          options={FILTER_OPTIONS.map(({ value, label, key }) => ({
            value: value as string,
            label,
            count: summary[key as keyof Summary],
          }))}
        />

        <form onSubmit={handleSearch} className="flex max-w-md gap-2">
          <input
            type="search"
            aria-label="Cari perusahaan atau email"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari perusahaan atau email"
            className={INPUT}
          />
          <button type="submit" disabled={isPending} className={BTN_SECONDARY}>Cari</button>
        </form>

        {loading ? (
          <Loading />
        ) : items.length === 0 ? (
          <div className={CARD}>
            <EmptyState
              title="Tidak ada mitra yang cocok"
              description="Coba ubah status atau kata kunci pencarian."
            />
          </div>
        ) : (
          <div className={`${CARD} overflow-x-auto`}>
            <table className={TABLE}>
              <thead>
                <tr>
                  <th className={TH}>Perusahaan</th>
                  <th className={`${TH} hidden sm:table-cell`}>Narahubung</th>
                  <th className={`${TH} hidden sm:table-cell`}>Status</th>
                  <th className={`${TH} hidden md:table-cell`}>Terdaftar</th>
                  <th className={TH} aria-label="Detail"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-150">
                {items.map((item) => (
                  <MitraRow key={item.userId} item={item} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </BKKLayout>
  );
}
