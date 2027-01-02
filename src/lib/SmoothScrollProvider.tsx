"use client";

import React, { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { ReactLenis, type LenisRef } from "lenis/react";
import "lenis/dist/lenis.css";

export { useLenis } from "lenis/react";

export default function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const lenisRef = useRef<LenisRef>(null);
  const pathname = usePathname();

  // Reset scroll ke atas saat rute berubah (kecuali jika ada target anchor hash di URL)
  useEffect(() => {
    const lenis = lenisRef.current?.lenis;
    if (!lenis) return;
    const target = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (!target) {
      lenis.scrollTo(0, { immediate: true });
      return;
    }

    // Tinggi bagian di atas target baru pas setelah dimuat, jadi posisinya dihitung ulang setiap
    // halaman berubah tinggi, sampai pengguna menggulir sendiri atau 3 detik berlalu.
    const pengamat = new ResizeObserver(() => {
      lenis.resize(); // Lenis memperbarui batas gulirnya terlambat; tanpa ini gulirannya terpotong.
      lenis.scrollTo(target, { offset: -80 });
    });
    const ambilAlih = (e: Event) => {
      pengamat.disconnect();
      if (e.type === "wheel") return; // roda sudah ditangani Lenis sendiri
      lenis.stop(); // membatalkan animasi yang sedang berjalan
      lenis.start();
    };
    pengamat.observe(document.body);
    const batas = setTimeout(() => pengamat.disconnect(), 3000);
    const masukan = ["wheel", "pointerdown", "keydown"];
    masukan.forEach((m) => window.addEventListener(m, ambilAlih, { once: true, passive: true }));
    return () => {
      pengamat.disconnect();
      clearTimeout(batas);
      masukan.forEach((m) => window.removeEventListener(m, ambilAlih));
    };
  }, [pathname]);

  // Ekspos instance Lenis secara global di window.lenis untuk navigasi terprogram & inspeksi
  useEffect(() => {
    const instance = lenisRef.current?.lenis;
    if (instance) {
      (window as unknown as { lenis?: typeof instance }).lenis = instance;
    }
    return () => {
      delete (window as unknown as { lenis?: unknown }).lenis;
    };
  }, []);

  return (
    <ReactLenis
      ref={lenisRef}
      root
      options={{
        lerp: 0.14,
        wheelMultiplier: 1.0,
        touchMultiplier: 1.0,
        syncTouch: false,
        smoothWheel: true,
        anchors: true,
        autoRaf: true,
        respectReducedMotion: true,
        allowNestedScroll: true,
      }}
    >
      {children}
    </ReactLenis>
  );
}
