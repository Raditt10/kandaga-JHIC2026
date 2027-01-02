"use client";

/**
 * /company/riwayat — Riwayat permintaan minat perusahaan.
 *
 * Heading outline:
 *   h1: "Riwayat Permintaan"
 *     h2: judul karya di tiap item riwayat
 */

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import CompanyLayout from "@/components/company/CompanyLayout";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  BTN_PRIMARY, BTN_SECONDARY, CARD, INPUT, LABEL, Loading, Notice, PageHeader, Quote, Status, Tabs,
} from "@/components/dashboard/kit";
import { STATUS_MINAT, TUJUAN_MINAT } from "@/lib/status-minat";

// ── Types ─────────────────────────────────────────────────────────────────

type RiwayatItem = {
  id:         string;
  status:     string;
  tujuan:     string;
  pesan:      string;
  catatanBkk: string | null;
  balasan:    string | null;
  createdAt:  string;
  updatedAt:  string;
  karya: {
    id:           string;
    title:        string;
    thumbnailUrl: string | null;
    jurusanNama:  string;
    siswaNama:    string;
    year:         number;
  };
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric", month: "long", year: "numeric",
  });
}

// ── Komponen item riwayat ─────────────────────────────────────────────────

function FormBalasan({ id, onSent }: { id: string; onSent: () => void }) {
  const [balasan, setBalasan] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res  = await fetch("/api/company/minat", {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ id, balasan }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Gagal mengirim balasan.");
      onSent();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim balasan.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={kirim} className="space-y-3">
      <div>
        <label htmlFor={`balasan-${id}`} className={LABEL}>Balasan Anda</label>
        <textarea
          id={`balasan-${id}`}
          value={balasan}
          onChange={(e) => setBalasan(e.target.value)}
          required
          minLength={10}
          maxLength={1000}
          rows={3}
          className={INPUT}
        />
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <button type="submit" disabled={loading} className={BTN_PRIMARY}>
        {loading ? "Mengirim…" : "Kirim Balasan"}
      </button>
    </form>
  );
}

function BarisRiwayat({ item, onReplied }: { item: RiwayatItem; onReplied: () => void }) {
  const s = STATUS_MINAT[item.status];
  const perluBalas = item.status === "klarifikasi";

  return (
    <li className="flex gap-5 p-5">
      <div className="relative hidden h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-ink-100 sm:block">
        {item.karya.thumbnailUrl && (
          <Image src={item.karya.thumbnailUrl} alt="" fill sizes="96px" className="object-cover" />
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-ink">{item.karya.title}</h2>
            <p className="text-sm text-ink-600">{item.karya.siswaNama}, {item.karya.jurusanNama}</p>
            <p className="text-sm text-ink-600">
              {TUJUAN_MINAT[item.tujuan] ?? item.tujuan}, dikirim {formatDate(item.createdAt)}
            </p>
          </div>
          <Status tone={s?.tone ?? "netral"}>{s?.label ?? item.status}</Status>
        </div>

        {item.catatanBkk && <Quote label="Catatan BKK">{item.catatanBkk}</Quote>}
        {item.balasan && <Quote label="Balasan Anda">{item.balasan}</Quote>}
        {perluBalas && <FormBalasan id={item.id} onSent={onReplied} />}

        <details>
          <summary className="-my-2 cursor-pointer py-2 text-sm text-ink-600 hover:text-ink">Pesan yang dikirim</summary>
          <div className="mt-3"><Quote label={formatDate(item.createdAt)}>{item.pesan}</Quote></div>
        </details>
      </div>
    </li>
  );
}

// ── Halaman ───────────────────────────────────────────────────────────────

export default function RiwayatPage() {
  const [items, setItems]     = useState<RiwayatItem[]>([]);
  const [filter, setFilter]   = useState("semua");
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");

  const fetchRiwayat = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res  = await fetch("/api/company/minat");
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Gagal memuat riwayat."); return; }
      setItems(data.items);
    } catch {
      setError("Kesalahan koneksi. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchRiwayat(); }, [fetchRiwayat]);

  const statusAda = Object.keys(STATUS_MINAT).filter((k) => items.some((i) => i.status === k));
  const tampil = filter === "semua" ? items : items.filter((i) => i.status === filter);

  return (
    <CompanyLayout>
      <PageHeader
        title="Riwayat Permintaan"
        description="Semua minat magang, rekrutmen, dan kolaborasi yang pernah Anda ajukan."
        actions={<Link href="/company/katalog" className={BTN_SECONDARY}>Ajukan Minat Baru</Link>}
      />

      {error && <Notice tone="error">{error}</Notice>}

      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <div className={CARD}>
          <EmptyState
            title="Belum ada permintaan"
            description="Ajukan minat pada sebuah karya di katalog, lalu pantau statusnya di sini."
          />
        </div>
      ) : (
        <div className="space-y-5">
          <Tabs
            label="Filter status permintaan"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "semua", label: "Semua", count: items.length },
              ...statusAda.map((k) => ({
                value: k,
                label: STATUS_MINAT[k].label,
                count: items.filter((i) => i.status === k).length,
              })),
            ]}
          />
          <ul className={`${CARD} divide-y divide-ink-150`}>
            {tampil.map((item) => (
              <BarisRiwayat key={item.id} item={item} onReplied={fetchRiwayat} />
            ))}
          </ul>
        </div>
      )}
    </CompanyLayout>
  );
}
