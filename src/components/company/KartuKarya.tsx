"use client";

/** Kartu karya siswa untuk /company/katalog dan /company/tersimpan. */

import Image from "next/image";
import BadgeKarya, { type Badge } from "@/components/gallery/BadgeKarya";
import { BTN_SECONDARY, CARD } from "@/components/dashboard/kit";

export type KaryaPerusahaan = {
  id:           string;
  title:        string;
  description:  string;
  year:         number;
  viewCount:    number;
  thumbnailUrl: string | null;
  jurusanNama:  string;
  siswaNama:    string;
  badges:       Badge[];
  isBookmarked: boolean;
};

export default function KartuKarya({
  item,
  onSimpan,
  onAjukan,
}: {
  item: KaryaPerusahaan;
  onSimpan: () => void;
  onAjukan: () => void;
}) {
  return (
    <article className={`${CARD} flex flex-col overflow-hidden`}>
      <div className="relative aspect-[16/10] bg-ink-100">
        {item.thumbnailUrl ? (
          <Image
            src={item.thumbnailUrl}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-sm text-ink-600">Tidak ada gambar</span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h2 className="line-clamp-2 font-heading text-base font-semibold leading-snug text-ink">{item.title}</h2>
        <p className="mt-1 text-sm text-ink-600">{item.siswaNama}, {item.jurusanNama}</p>
        <p className="mt-3 line-clamp-2 text-sm text-ink-700">{item.description}</p>
        {item.badges.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5"><BadgeKarya badges={item.badges} /></div>
        )}
        <p className="mb-5 mt-3 text-sm tabular-nums text-ink-600">{item.year}, {item.viewCount} kali dilihat</p>

        <div className="mt-auto flex gap-2">
          <button type="button" onClick={onAjukan} className={`${BTN_SECONDARY} flex-1`}>Ajukan Minat</button>
          <button
            type="button"
            aria-pressed={item.isBookmarked}
            onClick={onSimpan}
            className={`${BTN_SECONDARY} ${item.isBookmarked ? "text-primary" : ""}`}
          >
            {item.isBookmarked ? "Tersimpan" : "Simpan"}
          </button>
        </div>
      </div>
    </article>
  );
}
