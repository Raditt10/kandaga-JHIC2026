"use client";

import LatarAuth from "@/components/auth/LatarAuth";
import IkonKembali from "@/components/ui/IkonKembali";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import Image from "next/image";
import { XCircle, Mail, Loader2 } from "lucide-react";
import AjukanUlangForm from "@/components/company/AjukanUlangForm";

export default function MitraDitolakPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [isAllowed, setIsAllowed] = useState<boolean | null>(null);
  const bisaAjukan = status === "authenticated" && session?.user?.role?.toLowerCase() === "company";

  useEffect(() => {
    const isRejectedFlag =
      typeof window !== "undefined" &&
      sessionStorage.getItem("mitra_status_ditolak") === "true";

    // Status terbaru perusahaan yang login diperiksa AjukanUlangForm, yang juga mengarahkannya.
    if (isRejectedFlag || bisaAjukan) {
      setIsAllowed(true);
    } else if (status !== "loading") {
      setIsAllowed(false);
      router.replace("/auth/login");
    }
  }, [bisaAjukan, status, router]);

  if (isAllowed !== true) {
    return (
      <div className="min-h-screen w-full bg-[#a61743] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-white animate-spin" />
      </div>
    );
  }
  return (
    <div
      suppressHydrationWarning
      className="relative min-h-screen w-full bg-[#a61743] flex items-center justify-center p-4 pb-24 sm:p-6 lg:p-8 font-sans overflow-hidden"
    >
      <LatarAuth />

      {/* Main Floating Card */}
      <div className="relative z-10 w-full max-w-5xl xl:max-w-6xl bg-white rounded-3xl lg:rounded-[32px] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.25)] border border-white/40 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
        
        {/* Left Column: Status Information */}
        <div className="w-full flex flex-col justify-between py-2 sm:py-4">
          {/* Top Header: Back Link & Status Badge */}
          <div className="flex items-center justify-between gap-3 mb-4">
            <Link
              href="/"
              aria-label="Kembali ke Beranda"
              className="w-8 h-8 rounded-md bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-600 hover:text-zinc-900 transition shadow-2xs"
            >
              <IkonKembali className="w-4 h-4" />
            </Link>

            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1.5 shadow-2xs">
              <XCircle className="w-3.5 h-3.5 text-rose-600" />
              Pendaftaran Tidak Disetujui
            </span>
          </div>

          {/* Content Heading */}
          <div className="w-full max-w-[440px] mx-auto">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
              Pengajuan Belum Disetujui
            </h1>
            <p className="text-sm text-zinc-500 mt-2 mb-6 leading-relaxed">
              Setelah ditinjau oleh <strong className="text-zinc-800 font-semibold">Koordinator BKK SMKN 13 Bandung</strong>,
              pendaftaran kemitraan belum memenuhi kriteria kelengkapan data.
            </p>

            {/* Opsi Tindak Lanjut */}
            <div className="space-y-3 mb-5">
              <div className="flex items-start gap-3 p-3.5 rounded-xl border border-zinc-200 bg-zinc-50/70">
                <div className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-700 shrink-0 mt-0.5">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-zinc-800">
                    Hubungi Koordinator BKK
                  </p>
                  <p className="text-[11px] text-zinc-500 leading-relaxed mt-0.5">
                    Kirim email untuk menanyakan detail kekurangan dokumen atau klarifikasi.
                  </p>
                  <a
                    href="mailto:bkk@smkn13bandung.sch.id?subject=Klarifikasi%20Pendaftaran%20Mitra%20Kandaga"
                    className="-mb-2 inline-block py-2 text-xs font-semibold text-[#a61743] hover:underline"
                  >
                    bkk@<wbr />smkn13bandung.sch.id
                  </a>
                </div>
              </div>
            </div>

            {bisaAjukan ? (
              <AjukanUlangForm />
            ) : (
              <Link
                href="/auth/login"
                className="w-full bg-[#242c4b] hover:bg-[#1a2038] text-white py-3 rounded-md text-sm font-semibold transition-colors duration-150 flex items-center justify-center shadow-xs"
              >
                Masuk untuk Memperbaiki Pengajuan
              </Link>
            )}

            {/* Footer link */}
            <div className="text-center text-[11px] text-zinc-400 mt-5">
              Portal Kemitraan Industri SMKN 13 Bandung • Kandaga
            </div>
          </div>
        </div>

        {/* Right Column: Ilustrasi Mitra Perusahaan (company.webp) */}
        <div className="relative hidden lg:block w-full h-full min-h-[560px] rounded-2xl lg:rounded-[28px] overflow-hidden bg-[#7C0215]">
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(90deg, #7C0215 0%, #8C051A 55%, #8F071C 100%)" }}
            aria-hidden="true"
          />

          <Image
            src="/images/company.webp"
            alt="Ilustrasi Mitra Industri dan Perusahaan"
            fill
            priority
            unoptimized
            sizes="(min-width: 1280px) 512px, 448px"
            className="object-cover object-center select-none"
            draggable={false}
          />
        </div>

      </div>
    </div>
  );
}
