"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";

export interface NavbarProps {
  onOpenLogin?: () => void;
  onSelectCategory?: (category: string) => void;
}

const MENU_MOBILE = [
  { nav: "Beranda", id: "hero" },
  { nav: "Karya Kami", id: "galeri-section" },
  { nav: "Tentang Kami", id: "tentang-section" },
  { nav: "Jurusan", id: "jurusan-section" },
  { nav: "Mitra Perusahaan", id: "industri-section" },
  { nav: "Kontak", id: "footer" },
];

export default function Navbar({ onOpenLogin }: NavbarProps) {
  const [activeNav, setActiveNav] = useState("Beranda");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  const navigateToSection = (id: string) => {
    if (pathname === "/") {
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    router.push(`/#${id}`);
  };

  useEffect(() => {
    if (pathname !== "/") return;

    const sections = [
      { id: "hero", nav: "Beranda" },
      { id: "galeri-section", nav: "Karya Kami" },
      { id: "tentang-section", nav: "Tentang Kami" },
      { id: "jurusan-section", nav: "Jurusan" },
      { id: "industri-section", nav: "Mitra Perusahaan" },
      { id: "footer", nav: "Kontak" },
    ];

    const handleScroll = () => {
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 120
      ) {
        setActiveNav("Kontak");
        return;
      }

      if (window.scrollY < 300) {
        setActiveNav("Beranda");
        return;
      }

      const scrollPosition = window.scrollY + 220;
      for (let i = sections.length - 1; i >= 0; i--) {
        const item = sections[i];
        const el = document.getElementById(item.id);
        if (el) {
          const top = el.offsetTop;
          if (scrollPosition >= top) {
            setActiveNav(item.nav);
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

  return (
    <header className="fixed top-5 left-0 right-0 mx-auto z-50 w-[96%] max-w-5xl lg:max-w-6xl transform-gpu will-change-transform">
      {/* `kandaga-island-terang` = pulau terang. Pill ini berlatar `bg-white/98`
          yang sengaja tidak dipetakan ke tema gelap, jadi warna teksnya
          dikembalikan ke palet terang lewat globals.css. */}
      <div className="kandaga-island-terang bg-white/98 border border-zinc-200/90 shadow-sm shadow-zinc-900/5 rounded-full px-5 sm:px-7 py-2.5 flex items-center justify-between">
        {/* Left: Brand Icon & Navigation Links */}
        <div className="flex items-center gap-6 lg:gap-8">
          {/* Logo Brand Icon & Title (Minimalist & Elegant) */}
          <Link href="/" className="flex items-center gap-1.5 group shrink-0">
            <div className="w-8 h-8 relative rounded-full overflow-hidden shadow-xs ring-1 ring-zinc-900/5 transition-transform duration-200 group-hover:scale-105 shrink-0">
              <Image
                src="/logo.png"
                alt="Kandaga Logo"
                fill sizes="32px"
                className="object-contain"
                priority
              />
            </div> 
            <span className="select-none font-bold text-base sm:text-lg tracking-tight bg-gradient-to-r from-zinc-950 via-[#4e0e20] to-[#a61743] bg-clip-text text-transparent group-hover:from-zinc-900 group-hover:to-[#b81d4a] transition-all duration-300 whitespace-nowrap">
              KANDAGA
            </span>
          </Link>

          {/* Desktop Nav Links with Dropdown (Ordered by section sequence on landing page) */}
          {/* Mulai dari lg, bukan md: dengan 5 menu + "Mitra Perusahaan" + tombol
              "Masuk", isi pill navbar lebih lebar dari kontainernya di rentang
              768–1023px sehingga menu saling bertabrakan. Di bawah lg menu
              ditangani hamburger. */}
          <nav className="hidden lg:flex items-center gap-5 lg:gap-7 text-xs sm:text-sm font-medium text-zinc-600 whitespace-nowrap">
            {/* 1. Beranda */}
            <button
              type="button"
              onClick={() => {
                setActiveNav("Beranda");
                if (pathname === "/") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                } else {
                  router.push("/");
                }
              }}
              className={`hover:text-zinc-950 transition cursor-pointer py-1 whitespace-nowrap shrink-0 ${
                activeNav === "Beranda" ? "text-[#8B1A2F] font-bold" : ""
              }`}
            >
              Beranda
            </button>

            {/* 2. Galeri Karya (Section muncul kedua) */}
            <button
              type="button"
              onClick={() => {
                setActiveNav("Karya Kami");
                navigateToSection("galeri-section");
              }}
              className={`hover:text-zinc-950 transition cursor-pointer py-1 whitespace-nowrap shrink-0 ${
                activeNav === "Karya Kami" ? "text-[#8B1A2F] font-bold" : ""
              }`}
            >
              Karya Kami
            </button>

            {/* 3. Tentang Kami (Section muncul ketiga) */}
            <button
              type="button"
              onClick={() => {
                setActiveNav("Tentang Kami");
                navigateToSection("tentang-section");
              }}
              className={`hover:text-zinc-950 transition cursor-pointer py-1 whitespace-nowrap shrink-0 ${
                activeNav === "Tentang Kami" ? "text-[#8B1A2F] font-bold" : ""
              }`}
            >
              Tentang Kami
            </button>

            {/* 4. Jurusan (Section muncul setelah Tentang Kami) */}
            <button
              type="button"
              onClick={() => {
                setActiveNav("Jurusan");
                navigateToSection("jurusan-section");
              }}
              className={`hover:text-zinc-950 transition cursor-pointer py-1 whitespace-nowrap shrink-0 ${
                activeNav === "Jurusan" ? "text-[#8B1A2F] font-bold" : ""
              }`}
            >
              Jurusan
            </button>

            {/* 5. Kontak → scroll ke #footer */}
            <a
              href="#footer"
              onClick={(e) => {
                e.preventDefault();
                setActiveNav("Kontak");
                if (pathname !== "/") {
                  router.push("/#footer");
                  return;
                }
                document.getElementById("footer")?.scrollIntoView({ behavior: "smooth" });
              }}
              className={`hover:text-zinc-950 transition cursor-pointer py-1 whitespace-nowrap shrink-0 ${
                activeNav === "Kontak" ? "text-[#8B1A2F] font-bold" : ""
              }`}
            >
              Kontak
            </a>
          </nav>
        </div>

        {/* Right Action: Mitra Perusahaan + Profile Avatar or Login Button */}
        <div className="flex items-center gap-2 lg:gap-6">
          <button
            type="button"
            onClick={() => {
              setActiveNav("Mitra Perusahaan");
              navigateToSection("industri-section");
            }}
            className={`hidden lg:inline-block text-xs sm:text-sm font-medium hover:text-zinc-950 transition cursor-pointer whitespace-nowrap ${
              activeNav === "Mitra Perusahaan"
                ? "text-[#8B1A2F] font-bold"
                : "text-zinc-600"
            }`}
          >
            Mitra Perusahaan
          </button>

          <Link
            href="/auth/login"
            onClick={(e) => {
              if (onOpenLogin) {
                e.preventDefault();
                onOpenLogin();
              }
            }}
            className="bg-gradient-to-r from-[#891337] to-[#a61743] hover:from-[#76102f] hover:to-[#92143b] text-white px-5 sm:px-6 py-2 rounded-full text-xs font-bold tracking-wide transition-all duration-200 shadow-md shadow-[#891337]/25 hover:shadow-lg hover:shadow-[#891337]/35 cursor-pointer active:scale-95 max-lg:from-[#8B1A2F] max-lg:to-[#8B1A2F] max-lg:shadow-none max-lg:font-semibold"
          >
            Masuk
          </Link>

          {/* Mobile Hamburger toggle */}
          <button
            type="button"
            onClick={() => {
              menuRef.current?.showModal();
              setIsMobileMenuOpen(true);
            }}
            className="lg:hidden -my-2 -mr-2.5 flex h-11 w-11 items-center justify-center text-zinc-700 hover:text-black rounded-full cursor-pointer"
            aria-label="Buka menu navigasi"
            aria-haspopup="dialog"
            aria-controls="menu-mobile"
            aria-expanded={isMobileMenuOpen}
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Panel menu mobile. <dialog> modal: Escape, kunci fokus, dan latar gelapnya dari browser. */}
      <dialog
        id="menu-mobile"
        ref={menuRef}
        aria-label="Menu navigasi"
        data-lenis-prevent="true"
        onClose={() => setIsMobileMenuOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) menuRef.current?.close();
        }}
        className="kandaga-island-terang m-0 ml-auto h-dvh max-h-none w-80 max-w-[85vw] bg-[#fff] p-0 shadow-2xl transition-[translate,display,overlay] transition-discrete duration-300 ease-out translate-x-full open:translate-x-0 starting:open:translate-x-full backdrop:bg-black/50 motion-reduce:transition-none"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#f4f4f5] pl-6 pr-3">
            <span className="text-base font-bold tracking-tight text-[#8B1A2F]">KANDAGA</span>
            <button
              type="button"
              onClick={() => menuRef.current?.close()}
              aria-label="Tutup menu navigasi"
              className="flex h-11 w-11 items-center justify-center rounded-full text-zinc-700 hover:text-black cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-6 py-2 divide-y divide-zinc-100">
            {MENU_MOBILE.map(({ nav, id }) => {
              const aktif = pathname === "/" && activeNav === nav;
              return (
                <button
                  key={nav}
                  type="button"
                  aria-current={aktif ? "location" : undefined}
                  onClick={() => {
                    setActiveNav(nav);
                    menuRef.current?.close();
                    if (nav !== "Beranda") navigateToSection(id);
                    else if (pathname === "/") window.scrollTo({ top: 0, behavior: "smooth" });
                    else router.push("/");
                  }}
                  className={`block w-full min-h-13 text-left text-base transition-colors cursor-pointer ${
                    aktif ? "font-semibold text-[#8B1A2F]" : "font-medium text-zinc-700 hover:text-zinc-950"
                  }`}
                >
                  {nav}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0 border-t border-[#f4f4f5] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <Link
              href="/auth/login"
              onClick={(e) => {
                menuRef.current?.close();
                if (onOpenLogin) {
                  e.preventDefault();
                  onOpenLogin();
                }
              }}
              className="flex h-12 items-center justify-center rounded-lg bg-[#8B1A2F] text-sm font-semibold text-white transition-colors hover:bg-[#6B1424]"
            >
              Masuk
            </Link>
          </div>
        </div>
      </dialog>
    </header>
  );
}
