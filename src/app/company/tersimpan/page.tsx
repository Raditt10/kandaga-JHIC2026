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
import { BTN_SECONDARY, CARD, Loading, Notice, PageHeader } from "@/components/dashboard/kit";

export default function TersimpanPage() {
  const [items, setItems]     = useState<KaryaPerusahaan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");
  const [modalItem, setModalItem] = useState<MinatProject | null>(null);

  const fetchTersimpan = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      // Pakai endpoint katalog dengan filter bookmark=true
      // Fase ini: ambil semua karya dari katalog lalu filter isBookmarked
      // (API yang lebih spesifik bisa dipisah di iterasi berikutnya)
      const res  = await fetch("/api/company/katalog?page=1");
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Gagal memuat data."); return; }
      setItems(
        (data.items as KaryaPerusahaan[]).filter((i) => i.isBookmarked)
      );
    } catch {
      setError("Kesalahan koneksi. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTersimpan(); }, [fetchTersimpan]);

  const handleRemoveBookmark = async (projectId: string) => {
    try {
      const res = await fetch("/api/company/bookmark", {
        method:  "DELETE",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ projectId }),
      });
      if (!res.ok) return;
      setItems((prev) => prev.filter((i) => i.id !== projectId));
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

      {modalItem && <AjukanMinatModal project={modalItem} onClose={() => setModalItem(null)} />}
    </CompanyLayout>
  );
}
