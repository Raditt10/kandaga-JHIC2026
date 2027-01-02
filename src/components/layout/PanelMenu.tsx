"use client";

import { useRef, useState } from "react";
import { Menu, X } from "lucide-react";

/**
 * Tombol burger beserta panel menunya yang bergeser dari kanan.
 *
 * <dialog> modal: Escape, kunci fokus, dan latar gelapnya dari browser. Mengetuk tautan atau
 * tombol apa pun di dalamnya menutup panel lebih dulu, baru aksinya berjalan.
 *
 * Dua penyesuaian untuk Safari: posisi awal ditulis `[translate:100%]` karena variabel Tailwind
 * di dalam @starting-style diabaikan, dan tanpa dukungan `overlay` panel menutup seketika karena
 * selagi bergeser keluar ia sudah turun dari lapisan teratas dan melompat ke posisi lain.
 */
export default function PanelMenu({
  className = "",
  panelClassName = "",
  children,
}: {
  className?: string;
  /** Warna panel; ukuran dan gerakannya tetap. */
  panelClassName?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [terbuka, setTerbuka] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          ref.current?.showModal();
          setTerbuka(true);
        }}
        aria-label="Buka menu navigasi"
        aria-haspopup="dialog"
        aria-controls="menu-mobile"
        aria-expanded={terbuka}
        className={`flex h-11 w-11 items-center justify-center rounded-full text-ink-700 hover:text-ink cursor-pointer ${className}`}
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      <dialog
        id="menu-mobile"
        ref={ref}
        aria-label="Menu navigasi"
        data-lenis-prevent="true"
        onClose={() => setTerbuka(false)}
        onClickCapture={(e) => {
          const el = e.target as Element;
          if (el === e.currentTarget || el.closest("a, button")) ref.current?.close();
        }}
        className={`m-0 ml-auto h-dvh max-h-none w-80 max-w-[86vw] overflow-hidden rounded-l-3xl p-0 shadow-2xl translate-x-full open:translate-x-0 starting:open:[translate:100%] transition-[translate] duration-300 ease-out supports-[overlay:auto]:transition-[translate,display,overlay] supports-[overlay:auto]:transition-discrete motion-reduce:transition-none! backdrop:bg-black/50 ${panelClassName}`}
      >
        <div className="flex h-full flex-col overflow-y-auto">
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            className="mr-4 mt-4 flex h-11 w-11 shrink-0 items-center justify-center self-end rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-current"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          {children}
        </div>
      </dialog>
    </>
  );
}
