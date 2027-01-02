"use client";

/**
 * /company/katalog — Jelajahi katalog karya siswa.
 *
 * Heading outline (design-rules §3):
 *   h1: "Katalog Karya"
 *     h2: judul tiap kartu karya (h2 karena di bawah h1 halaman)
 */

import { useCallback, useEffect, useState, useTransition } from "react";
import CompanyLayout from "@/components/company/CompanyLayout";
import AjukanMinatModal, { type MinatProject } from "@/components/company/AjukanMinatModal";
import EmptyState from "@/components/ui/EmptyState";
import { FilterDropdown } from "@/components/ui/FilterDropdown";
import KartuKarya, { type KaryaPerusahaan } from "@/components/company/KartuKarya";
import { BTN_SECONDARY, CARD, INPUT, Loading, Notice, PageHeader, Pagination } from "@/components/dashboard/kit";

// ── Filter jurusan ────────────────────────────────────────────────────────

const FILTERS = [
  { value: "",             label: "Semua" },
  { value: "rpl",          label: "RPL" },
  { value: "tkj",          label: "TKJ" },
  { value: "analis-kimia", label: "Analis Kimia" },
];

// ── Halaman utama ─────────────────────────────────────────────────────────

export default function KatalogPage() {
  const [items, setItems]           = useState<KaryaPerusahaan[]>([]);
  const [total, setTotal]           = useState(0);
  const [page, setPage]             = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState("");
  const [query, setQuery]           = useState("");
  const [jurusan, setJurusan]       = useState("");
  const [modalItem, setModalItem]   = useState<MinatProject | null>(null);
  const [isPending, startTransition]= useTransition();

  // ── Fetch katalog ──────────────────────────────────────────────────
  const fetchKatalog = useCallback(async (
    q: string, j: string, p: number
  ) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        ...(q ? { q } : {}),
        ...(j ? { jurusan: j } : {}),
        page: String(p),
      });
      const res  = await fetch(`/api/company/katalog?${params}`);
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Gagal memuat katalog."); return; }
      setItems(data.items);
      setTotal(data.pagination.total);
      setTotalPages(data.pagination.totalPages);
    } catch {
      setError("Kesalahan koneksi. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchKatalog(query, jurusan, page); }, []);

  // ── Handle filter change ───────────────────────────────────────────
  const handleJurusanChange = (val: string) => {
    startTransition(() => {
      setJurusan(val);
      setPage(1);
      fetchKatalog(query, val, 1);
    });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(() => {
      setPage(1);
      fetchKatalog(query, jurusan, 1);
    });
  };

  

  // ── Handle bookmark toggle ─────────────────────────────────────────
  const handleBookmarkToggle = async (projectId: string, current: boolean) => {
    const method = current ? "DELETE" : "POST";
    try {
      const res = await fetch("/api/company/bookmark", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });
      if (!res.ok) return;
      // Update lokal tanpa refetch
      setItems((prev) =>
        prev.map((item) =>
          item.id === projectId ? { ...item, isBookmarked: !current } : item
        )
      );
    } catch { /* silent */ }
  };

  return (
    <CompanyLayout>

      <PageHeader
        title="Katalog Karya"
        description={`${total > 0 ? `${total} karya` : "Karya"} siswa SMKN 13 Bandung yang sudah diverifikasi guru.`}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <form onSubmit={handleSearch} className="flex w-full max-w-md gap-2">
          <input
            type="search"
            aria-label="Cari judul karya"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul karya"
            className={INPUT}
          />
          <button type="submit" className={BTN_SECONDARY}>Cari</button>
        </form>
        <FilterDropdown
          label="Jurusan"
          value={jurusan}
          onChange={handleJurusanChange}
          disabled={isPending}
          options={FILTERS}
        />
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <div className={CARD}>
          <EmptyState
            title="Tidak ada karya yang cocok"
            description="Coba ubah kata kunci atau pilihan jurusan."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <KartuKarya
              key={item.id}
              item={item}
              onSimpan={() => handleBookmarkToggle(item.id, item.isBookmarked)}
              onAjukan={() => setModalItem(item)}
            />
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        onChange={(p) => { setPage(p); fetchKatalog(query, jurusan, p); }}
      />

      {/* Modal ajukan minat */}
      {modalItem && (
        <AjukanMinatModal
          project={modalItem}
          onClose={() => setModalItem(null)}
        />
      )}

    </CompanyLayout>
  );
}
