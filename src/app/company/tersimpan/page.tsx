"use client";

/**
 * /company/tersimpan — Daftar karya yang di-bookmark perusahaan ini.
 *
 * Heading outline:
 *   h1: "Karya Tersimpan"
 *     h2: judul kartu karya
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import CompanyLayout from "@/components/company/CompanyLayout";
import AjukanMinatModal, { type MinatProject } from "@/components/company/AjukanMinatModal";
import { EmptyState } from "@/components/ui/EmptyState";
import KartuKarya, { type KaryaPerusahaan } from "@/components/company/KartuKarya";
import { BTN_SECONDARY, CARD, Loading, Notice, PageHeader, Pagination } from "@/components/dashboard/kit";

export default function TersimpanPage() {
  const [items, setItems]     = useState<KaryaPerusahaan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");
  const [page, setPage]       = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalItem, setModalItem] = useState<MinatProject | null>(null);

  const fetchTersimpan = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res  = await fetch(`/api/company/katalog?tersimpan=1&page=${page}`);
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Gagal memuat data."); return; }
      // Halaman terakhir bisa habis setelah karyanya dihapus dari simpanan.
      if (data.items.length === 0 && page > 1) { setPage(page - 1); return; }
      setItems(data.items);
      setTotalPages(data.pagination.totalPages);
    } catch {
      setError("Kesalahan koneksi. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchTersimpan(); }, [fetchTersimpan]);

  const handleRemoveBookmark = async (projectId: string) => {
    try {
      const res = await fetch("/api/company/bookmark", {
        method:  "DELETE",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ projectId }),
      });
      if (!res.ok) return;
      fetchTersimpan();
    } catch { /* silent */ }
  };

  return (
    <CompanyLayout>
      <PageHeader
        title="Karya Tersimpan"
        description="Karya siswa yang Anda simpan untuk ditinjau kembali."
        actions={<Link href="/company/katalog" className={BTN_SECONDARY}>Buka Katalog</Link>}
      />

      {error && <Notice tone="error">{error}</Notice>}

      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <div className={CARD}>
          <EmptyState
            title="Belum ada karya yang disimpan"
            description="Simpan karya dari katalog agar mudah ditemukan lagi di sini."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <KartuKarya
              key={item.id}
              item={item}
              onSimpan={() => handleRemoveBookmark(item.id)}
              onAjukan={() => setModalItem(item)}
            />
          ))}
        </div>
      )}

      {!loading && <Pagination page={page} totalPages={totalPages} onChange={setPage} />}

      {modalItem && <AjukanMinatModal project={modalItem} onClose={() => setModalItem(null)} />}
    </CompanyLayout>
  );
}
