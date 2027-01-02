"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import DashboardLayout from "@/components/DashboardLayout";
import Loading from "@/components/ui/Loading";
import type { JurusanSlug } from "@/types";
import { MAX_BLUD_NOTES, MAX_GAMBAR, MAX_TAGLINE } from "@/lib/project-input";
import { ACCEPT_GAMBAR, IMAGE_EXT } from "@/lib/upload-types";
import {
  Bagian, BTN_PRIMARY, BTN_SECONDARY, CARD, INPUT, LABEL, LINK, Notice, PageHeader,
} from "@/components/dashboard/kit";

/** Istilah formulir yang menyesuaikan jurusan. */
const TEKS_JURUSAN: Record<
  JurusanSlug,
  { alat: string; alatLain: string; tautan1: string; tautan2: string }
> = {
  "analis-kimia": {
    alat: "Metode dan instrumen",
    alatLain: "Metode atau instrumen lain",
    tautan1: "Tautan laporan riset (opsional)",
    tautan2: "Tautan data pengujian (opsional)",
  },
  tkj: {
    alat: "Perangkat dan protokol",
    alatLain: "Perangkat atau protokol lain",
    tautan1: "Tautan demo topologi atau simulasi (opsional)",
    tautan2: "Tautan dokumentasi konfigurasi (opsional)",
  },
  rpl: {
    alat: "Teknologi yang digunakan",
    alatLain: "Pustaka, database, atau framework lain",
    tautan1: "Tautan demo (opsional)",
    tautan2: "Tautan repositori (opsional)",
  },
};

const JURUSAN: { id: JurusanSlug; label: string }[] = [
  { id: "rpl", label: "RPL" },
  { id: "tkj", label: "TKJ" },
  { id: "analis-kimia", label: "Analis Kimia" },
];

const BENTUK_BLUD = [
  { id: "produk", label: "Produk jadi atau lisensi" },
  { id: "jasa", label: "Jasa pesanan khusus" },
  { id: "pengujian", label: "Jasa uji atau konsultasi" },
];

/** Pilihan radio dengan penjelasan di bawah labelnya. */
function Pilihan({
  name,
  checked,
  onChange,
  label,
  desc,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  desc: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-ink-150 px-4 py-3 has-checked:border-primary">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="mt-1 accent-primary" />
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        <span className="block text-sm text-ink-600">{desc}</span>
      </span>
    </label>
  );
}

const TOOLS_BY_MAJOR: Record<JurusanSlug, string[]> = {
  "analis-kimia": [
    "Spektrofotometri UV-Vis",
    "Titrasi Kimia (Volumetri)",
    "Kromatografi Gas (GC)",
    "HPLC",
    "AAS (Serapan Atom)",
    "Gravimetri",
    "Uji Mikrobiologi",
    "Refraktometer",
    "pH Meter Digital",
    "Quality Assurance (QA/QC)",
    "ISO 17025",
    "Preparasi Sampel Lab",
  ],
  tkj: [
    "MikroTik RouterOS",
    "Cisco Packet Tracer",
    "Linux Debian / Ubuntu",
    "Wireshark",
    "IoT / ESP32",
    "Arduino",
    "LoRaWAN",
    "Fiber Optic Fusion Splicer",
    "Routing OSPF/BGP",
    "Network Security / Firewall",
    "Docker / Container",
    "SNMP Monitoring",
  ],
  rpl: [
    "Next.js",
    "React",
    "TypeScript",
    "Tailwind CSS",
    "Node.js",
    "Python",
    "PostgreSQL",
    "Prisma ORM",
    "Flutter",
    "RESTful API",
    "Git & GitHub",
    "Docker",
  ],
};

export default function CreateProjectPage() {
  const router = useRouter();
  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      router.push("/auth/login");
    },
  });

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isUploadingCover, setIsUploadingCover] = useState<boolean>(false);

  /*
   * Mode edit draf.
   *
   * Id karya dibaca dari query string (`?edit=<id>`) di dalam efek, bukan lewat
   * `useSearchParams()`. Hook itu mewajibkan Suspense boundary pada halaman
   * yang diprerender statis, sedangkan halaman ini memang statis — membacanya
   * lewat `window` di efek menjaga status render itu tetap sama.
   */
  const [editId, setEditId] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [coverError, setCoverError] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);

  // Form states
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [major, setMajor] = useState<JurusanSlug>("rpl");
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [isPrivate, setIsPrivate] = useState<boolean>(false);
  const [coverImage, setCoverImage] = useState<string>("");
  // Hanya gambar tambahan; sampul disimpan terpisah di `coverImage`.
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [isUploadingGallery, setIsUploadingGallery] = useState<boolean>(false);
  const [galleryError, setGalleryError] = useState("");
  const [description, setDescription] = useState("");
  const [mainFeatures, setMainFeatures] = useState<string[]>([]);
  const [newHighlight, setNewHighlight] = useState("");
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [customToolInput, setCustomToolInput] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [docUrl, setDocUrl] = useState("");

  // Advisor State
  type AdvisorItem = { id: string; name: string; nip: string | null; majorName: string; majorFullName?: string };
  const [advisors, setAdvisors] = useState<AdvisorItem[]>([]);
  const [advisorId, setAdvisorId] = useState("");
  const [targetAdvisorId, setTargetAdvisorId] = useState<string>("");
  const [isLoadingAdvisors, setIsLoadingAdvisors] = useState(true);

  // BLUD (Teaching Factory) States
  const [isBludReady, setIsBludReady] = useState<boolean>(false);
  const [bludType, setBludType] = useState<string>("produk");
  const [bludPrice, setBludPrice] = useState<string>("");
  const [bludNotes, setBludNotes] = useState<string>("");

  // ── Mode edit draf: baca id karya dari query string ──
  React.useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("edit");
    setEditId(id && id.trim() ? id.trim() : null);
  }, []);

  // ── Isi formulir dengan data draf yang akan diedit ──
  React.useEffect(() => {
    if (!editId) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(`/api/student/projects/${editId}`, { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Gagal memuat data karya.");
        if (cancelled) return;

        const p = data.project ?? {};
        setTitle(p.title ?? "");
        setTagline(p.tagline ?? "");
        setBludNotes(p.bludNotes ?? "");
        setDescription(p.description ?? "");
        setMajor((p.major as JurusanSlug) ?? "rpl");
        setYear(Number(p.year) || new Date().getFullYear());
        setSelectedTools(Array.isArray(p.tools) ? p.tools : []);

        const advId = p.advisorId || p.advisor?.id || "";
        if (advId) {
          setTargetAdvisorId(advId);
          setAdvisorId(advId);
        }

        // Parsing BLUD & Highlights
        const rawHighlights: string[] = Array.isArray(p.solutionHighlights) ? p.solutionHighlights : [];
        const bludItem = rawHighlights.find((h) => typeof h === "string" && h.includes("Komersialisasi BLUD"));
        if (bludItem) {
          setIsBludReady(true);
          if (bludItem.toLowerCase().includes("jasa custom")) {
            setBludType("jasa");
          } else if (bludItem.toLowerCase().includes("jasa uji") || bludItem.toLowerCase().includes("konsultasi")) {
            setBludType("pengujian");
          } else {
            setBludType("produk");
          }
          const priceMatch = bludItem.match(/Estimasi:\s*([^)]+)/);
          if (priceMatch && priceMatch[1]) {
            setBludPrice(priceMatch[1].trim());
          }
        } else {
          setIsBludReady(false);
        }
        const cleanHighlights = rawHighlights.filter(
          (h) => typeof h === "string" && !h.includes("Komersialisasi BLUD")
        );
        if (cleanHighlights.length > 0) {
          setMainFeatures(cleanHighlights);
        }

        setCoverImage(p.coverImage ?? "");
        setGalleryImages((p.galleryImages ?? []).filter((url: string) => url !== p.coverImage));
        setGithubUrl(p.links?.githubUrl ?? p.githubUrl ?? "");
        setDemoUrl(p.links?.demoUrl ?? p.demoUrl ?? "");
        setIsPrivate(Boolean(p.isPrivate || p.status === "private"));
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Gagal memuat data karya.");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [editId]);

  React.useEffect(() => {
    let cancelled = false;
    setIsLoadingAdvisors(true);
    fetch(`/api/student/advisors?major=${major}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => {
        if (cancelled) return;
        const list: AdvisorItem[] = data.advisors ?? [];
        setAdvisors(list);
        if (list.length > 0) {
          setAdvisorId((prev) => {
            const preferred = targetAdvisorId || prev;
            if (preferred && list.some((a) => a.id === preferred)) {
              return preferred;
            }
            return list[0].id;
          });
        } else {
          setAdvisorId("");
        }
      })
      .catch((err) => {
        console.error("Failed to load advisors:", err);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingAdvisors(false);
      });
    return () => {
      cancelled = true;
    };
  }, [major, targetAdvisorId]);

  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const galleryFileInputRef = useRef<HTMLInputElement | null>(null);

  // ── Jurusan Change Handler ──
  const handleMajorChange = (newMajor: JurusanSlug) => {
    setMajor(newMajor);
    setSelectedTools([]);
  };

  // ── Image Upload Handlers ──
  const uploadImage = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/upload", { method: "POST", body: formData });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) {
      throw new Error(data.error || "Gagal mengunggah gambar ke server.");
    }
    return data.url;
  };

  const handleGalleryUpload = async (files: File[]) => {
    const sisa = MAX_GAMBAR - 1 - galleryImages.length;
    const dipilih = files.slice(0, sisa);

    setGalleryError("");
    setIsUploadingGallery(true);
    const hasil = await Promise.allSettled(dipilih.map(uploadImage));
    setIsUploadingGallery(false);

    setGalleryImages((prev) => [
      ...prev,
      ...hasil.flatMap((r) => (r.status === "fulfilled" ? [r.value] : [])),
    ]);
    const masalah = hasil.flatMap((r, i) =>
      r.status === "rejected" ? [`${dipilih[i].name}: ${r.reason.message}`] : []
    );
    if (files.length > sisa) {
      masalah.push(`${files.length - sisa} gambar tidak diunggah karena melewati batas ${MAX_GAMBAR - 1} gambar tambahan.`);
    }
    setGalleryError(masalah.join(" "));
  };

  const handleCoverUpload = async (file: File) => {
    if (!IMAGE_EXT.has(file.type)) {
      setCoverError("Pilih berkas gambar JPG, PNG, atau WebP.");
      return;
    }

    setCoverError("");
    setIsUploadingCover(true);
    try {
      setCoverImage(await uploadImage(file));
    } catch (err) {
      setCoverError(err instanceof Error ? err.message : "Gagal mengunggah gambar sampul.");
    } finally {
      setIsUploadingCover(false);
    }
  };

  // Solution highlights handlers
  const handleAddHighlight = () => {
    if (newHighlight.trim()) {
      setMainFeatures([...mainFeatures, newHighlight.trim()]);
      setNewHighlight("");
    }
  };

  const handleRemoveHighlight = (idx: number) => {
    setMainFeatures(mainFeatures.filter((_, i) => i !== idx));
  };

  // Tools handlers
  const handleToggleTool = (tool: string) => {
    if (selectedTools.includes(tool)) {
      setSelectedTools(selectedTools.filter((t) => t !== tool));
    } else {
      setSelectedTools([...selectedTools, tool]);
    }
  };

  const handleAddCustomTool = () => {
    if (customToolInput.trim() && !selectedTools.includes(customToolInput.trim())) {
      setSelectedTools([...selectedTools, customToolInput.trim()]);
      setCustomToolInput("");
    }
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!title.trim() || !description.trim()) {
      setFormError("Lengkapi judul dan deskripsi karya.");
      return;
    }

    if (!isPrivate && !coverImage) {
      setFormError("Unggah gambar sampul karya terlebih dahulu.");
      return;
    }

    setIsLoading(true);
    try {
      const majorLabels: Record<JurusanSlug, string> = {
        rpl: "RPL",
        tkj: "TKJ",
        "analis-kimia": "Analis Kimia",
      };

      const bludFeatures = isBludReady
        ? [
            `Tersedia Komersialisasi BLUD (${
              bludType === "produk"
                ? "Produk Jadi / Lisensi"
                : bludType === "jasa"
                ? "Jasa Custom Order"
                : "Jasa Uji / Konsultasi"
            }${bludPrice.trim() ? ` — Estimasi: ${bludPrice.trim()}` : ""})`,
          ]
        : [];

      const fallbackCover =
        major === "analis-kimia"
          ? "/images/preview-kimia.jpg"
          : major === "tkj"
          ? "/images/preview-iot.jpg"
          : "/images/preview-rpl.jpg";

      const finalCover = coverImage || fallbackCover;

      const newProjectData = {
        title: title.trim(),
        tagline: tagline.trim(),
        description: description.trim(),
        bludNotes: isBludReady ? bludNotes.trim() : "",
        mainFeatures: [...mainFeatures, ...bludFeatures],
        major,
        majorLabel: majorLabels[major],
        year: Number(year),
        coverImage: finalCover,
        galleryImages: [finalCover, ...galleryImages],
        status: isPrivate ? "private" : "pending",
        isPrivate,
        tools: selectedTools,
        githubUrl: githubUrl.trim() || undefined,
        demoUrl: demoUrl.trim() || undefined,
        ...(advisorId ? { advisorId } : {}),
        links: {
          demoUrl: demoUrl.trim() || undefined,
          githubUrl: githubUrl.trim() || undefined,
          docUrl: docUrl.trim() || undefined,
        },
      };

      /*
       * Mode edit memakai PUT, yang menerima seluruh kolom yang dapat diubah siswa.
       */
      const payload = editId
        ? {
            title: newProjectData.title,
            tagline: newProjectData.tagline,
            description: newProjectData.description,
            bludNotes: newProjectData.bludNotes,
            mainFeatures: newProjectData.mainFeatures,
            major,
            year: newProjectData.year,
            coverImage: finalCover,
            galleryImages: newProjectData.galleryImages,
            tools: selectedTools,
            githubUrl: githubUrl.trim(),
            demoUrl: demoUrl.trim(),
            isPrivate,
            advisorId: advisorId || null,
          }
        : newProjectData;

      const response = await fetch(
        editId ? `/api/student/projects/${editId}` : "/api/student/projects",
        {
          method: editId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Gagal menyimpan karya ke database.");
      }

      // Setelah menyimpan perubahan, kembali ke halaman detailnya supaya hasil
      // perubahannya langsung terlihat (halaman itu memuat ulang dari API).
      router.push(
        editId ? `/student/my-projects/${editId}` : `/student?tab=karya-saya&${isPrivate ? "draft" : "uploaded"}=true`
      );
    } catch (err: any) {
      setFormError(err.message || "Terjadi kesalahan saat menyimpan karya.");
    } finally {
      setIsLoading(false);
    }
  };

  const teks = TEKS_JURUSAN[major];

  return (
    <DashboardLayout roleTitle="Siswa" roleSlug="student" activeTab="karya-saya">
      {isLoading && <Loading text="Menyimpan karya..." />}

      <PageHeader
        title={editId ? "Edit Karya" : "Unggah Karya"}
        description="Isian tanpa tanda opsional wajib diisi."
        back={{ href: "/student?tab=karya-saya", label: "Karya Saya" }}
      />

      {loadError && <Notice tone="error">Karya gagal dimuat. {loadError}</Notice>}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className={`${CARD} divide-y divide-ink-150`}>
          <Bagian judul="Identitas karya" keterangan="Guru pembimbing yang dipilih akan memeriksa karya ini.">
            <div>
              <label htmlFor="judul" className={LABEL}>Judul karya</label>
              <input id="judul" type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className={INPUT} />
            </div>
            <div>
              <label htmlFor="tagline" className={LABEL}>Ringkasan satu kalimat (opsional)</label>
              <input
                id="tagline"
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                maxLength={MAX_TAGLINE}
                className={INPUT}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="jurusan" className={LABEL}>Jurusan</label>
                <select
                  id="jurusan"
                  value={major}
                  onChange={(e) => handleMajorChange(e.target.value as JurusanSlug)}
                  className={INPUT}
                >
                  {JURUSAN.map((j) => <option key={j.id} value={j.id}>{j.label}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="tahun" className={LABEL}>Tahun pembuatan</label>
                <input
                  id="tahun"
                  type="number"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  min={2020}
                  max={2030}
                  className={INPUT}
                />
              </div>
            </div>
            <div>
              <label htmlFor="pembimbing" className={LABEL}>Guru pembimbing</label>
              {!isLoadingAdvisors && advisors.length === 0 ? (
                <Notice tone="info">Belum ada guru pembimbing yang terdaftar untuk jurusan ini.</Notice>
              ) : (
                <select
                  id="pembimbing"
                  required
                  disabled={isLoadingAdvisors}
                  value={advisorId}
                  onChange={(e) => setAdvisorId(e.target.value)}
                  className={INPUT}
                >
                  <option value="">{isLoadingAdvisors ? "Memuat daftar guru…" : "Pilih guru pembimbing"}</option>
                  {advisors.map((a) => (
                    <option key={a.id} value={a.id}>{a.name} ({a.majorName})</option>
                  ))}
                </select>
              )}
            </div>
          </Bagian>

          <Bagian judul="Isi karya" keterangan="Jelaskan masalah yang diselesaikan, cara kerjanya, dan hasil pengujiannya.">
            <div>
              <label htmlFor="deskripsi" className={LABEL}>Deskripsi</label>
              <textarea
                id="deskripsi"
                rows={7}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={INPUT}
              />
            </div>

            <div>
              <label htmlFor="keunggulan" className={LABEL}>Keunggulan (opsional)</label>
              {mainFeatures.length > 0 && (
                <ul className="mb-3 divide-y divide-ink-150 border-y border-ink-150">
                  {mainFeatures.map((item, idx) => (
                    <li key={idx} className="flex items-start justify-between gap-4 py-2.5 text-sm text-ink-700">
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveHighlight(idx)}
                        aria-label={`Hapus keunggulan: ${item}`}
                        className={LINK}
                      >
                        Hapus
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex gap-2">
                <input
                  id="keunggulan"
                  type="text"
                  value={newHighlight}
                  onChange={(e) => setNewHighlight(e.target.value)}
                  placeholder="Satu poin, lalu tekan Enter"
                  className={INPUT}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddHighlight();
                    }
                  }}
                />
                <button type="button" onClick={handleAddHighlight} className={BTN_SECONDARY}>Tambah</button>
              </div>
            </div>

            <div>
              <p className={LABEL}>{teks.alat}</p>
              <div className="mb-3 flex flex-wrap gap-2">
                {[...new Set([...TOOLS_BY_MAJOR[major], ...selectedTools])].map((tool) => {
                  const dipilih = selectedTools.includes(tool);
                  return (
                    <button
                      key={tool}
                      type="button"
                      aria-pressed={dipilih}
                      onClick={() => handleToggleTool(tool)}
                      className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm transition-colors ${
                        dipilih
                          ? "border-primary bg-primary/10 font-medium text-primary"
                          : "border-ink-150 text-ink-700 hover:bg-ink-100"
                      }`}
                    >
                      {tool}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label={teks.alatLain}
                  value={customToolInput}
                  onChange={(e) => setCustomToolInput(e.target.value)}
                  placeholder={teks.alatLain}
                  className={INPUT}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomTool();
                    }
                  }}
                />
                <button type="button" onClick={handleAddCustomTool} className={BTN_SECONDARY}>Tambah</button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="tautan1" className={LABEL}>{teks.tautan1}</label>
                <input
                  id="tautan1"
                  type="url"
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  placeholder="https://"
                  className={INPUT}
                />
              </div>
              <div>
                <label htmlFor="tautan2" className={LABEL}>{teks.tautan2}</label>
                <input
                  id="tautan2"
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://"
                  className={INPUT}
                />
              </div>
            </div>
          </Bagian>

          <Bagian judul="Siapa yang bisa melihat" keterangan="Bisa diubah lagi selama karya belum disetujui.">
            <fieldset className="grid gap-3">
              <legend className="sr-only">Visibilitas karya</legend>
              <Pilihan
                name="visibilitas"
                checked={!isPrivate}
                onChange={() => setIsPrivate(false)}
                label="Publik"
                desc="Dikirim ke guru untuk dikurasi, lalu tayang di galeri setelah disetujui."
              />
              <Pilihan
                name="visibilitas"
                checked={isPrivate}
                onChange={() => setIsPrivate(true)}
                label="Privat"
                desc="Disimpan sebagai draf dan tidak tampil di galeri."
              />
            </fieldset>
          </Bagian>

          {!isPrivate && (
            <Bagian judul="Gambar" keterangan="JPG, PNG, atau WebP, maksimal 10 MB per gambar. Sampul paling pas dengan rasio 16:9.">
              <div>
                <p className={LABEL}>Gambar sampul</p>
                <input
                  type="file"
                  ref={coverFileInputRef}
                  accept={ACCEPT_GAMBAR}
                  aria-label="Pilih gambar sampul"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) handleCoverUpload(file);
                  }}
                />
                {coverImage && (
                  <div className="relative mb-3 aspect-[16/9] max-w-md overflow-hidden rounded-lg border border-ink-150 bg-ink-100">
                    <Image src={coverImage} alt="Pratinjau sampul" fill sizes="450px" className="object-cover" />
                  </div>
                )}
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => coverFileInputRef.current?.click()}
                    disabled={isUploadingCover}
                    className={BTN_SECONDARY}
                  >
                    {isUploadingCover ? "Mengunggah…" : coverImage ? "Ganti Sampul" : "Pilih Sampul"}
                  </button>
                  {coverImage && (
                    <button type="button" onClick={() => setCoverImage("")} className={LINK}>Hapus sampul</button>
                  )}
                </div>
                {coverError && <p role="alert" className="mt-2 text-sm text-rose-600">{coverError}</p>}
              </div>

              <div>
                <p className={LABEL}>
                  Gambar tambahan (opsional), {galleryImages.length} dari {MAX_GAMBAR - 1}
                </p>
                {galleryImages.length > 0 && (
                  <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {galleryImages.map((url, idx) => (
                      <li key={url} className="space-y-1">
                        <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-ink-150 bg-ink-100">
                          <Image src={url} alt={`Gambar tambahan ${idx + 1}`} fill sizes="200px" className="object-cover" />
                        </div>
                        <button
                          type="button"
                          onClick={() => setGalleryImages((prev) => prev.filter((u) => u !== url))}
                          aria-label={`Hapus gambar tambahan ${idx + 1}`}
                          className={LINK}
                        >
                          Hapus
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <input
                  type="file"
                  ref={galleryFileInputRef}
                  accept={ACCEPT_GAMBAR}
                  multiple
                  aria-label="Pilih gambar tambahan"
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    e.target.value = "";
                    if (files.length > 0) handleGalleryUpload(files);
                  }}
                />
                {galleryImages.length < MAX_GAMBAR - 1 && (
                  <button
                    type="button"
                    onClick={() => galleryFileInputRef.current?.click()}
                    disabled={isUploadingGallery}
                    className={BTN_SECONDARY}
                  >
                    {isUploadingGallery ? "Mengunggah…" : "Tambah Gambar"}
                  </button>
                )}
                {galleryError && <p role="alert" className="mt-2 text-sm text-rose-600">{galleryError}</p>}
              </div>
            </Bagian>
          )}

          <Bagian judul="Penawaran lewat BLUD" keterangan="BLUD adalah unit usaha sekolah yang memasarkan karya dan jasa siswa.">
            <fieldset className="grid gap-3">
              <legend className="sr-only">Kesediaan dijual</legend>
              <Pilihan
                name="blud"
                checked={!isBludReady}
                onChange={() => setIsBludReady(false)}
                label="Tidak dijual"
                desc="Karya hanya untuk portofolio dan dokumentasi sekolah."
              />
              <Pilihan
                name="blud"
                checked={isBludReady}
                onChange={() => setIsBludReady(true)}
                label="Bersedia ditawarkan"
                desc="Karya bisa diproduksi, dijual, atau dilisensikan lewat BLUD."
              />
            </fieldset>

            {isBludReady && (
              <>
                <div>
                  <label htmlFor="blud-bentuk" className={LABEL}>Bentuk penawaran</label>
                  <select id="blud-bentuk" value={bludType} onChange={(e) => setBludType(e.target.value)} className={INPUT}>
                    {BENTUK_BLUD.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
                  </select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="blud-harga" className={LABEL}>Estimasi harga (opsional)</label>
                    <input
                      id="blud-harga"
                      type="text"
                      value={bludPrice}
                      onChange={(e) => setBludPrice(e.target.value)}
                      placeholder="Misalnya mulai Rp 1.500.000"
                      className={INPUT}
                    />
                  </div>
                  <div>
                    <label htmlFor="blud-catatan" className={LABEL}>Kesiapan produksi (opsional)</label>
                    <input
                      id="blud-catatan"
                      type="text"
                      value={bludNotes}
                      onChange={(e) => setBludNotes(e.target.value)}
                      maxLength={MAX_BLUD_NOTES}
                      placeholder="Misalnya butuh 2 minggu"
                      className={INPUT}
                    />
                  </div>
                </div>
              </>
            )}
          </Bagian>
        </div>

        {formError && <Notice tone="error">{formError}</Notice>}

        <div className="flex justify-end">
          <button type="submit" disabled={isLoading || isUploadingCover || isUploadingGallery} className={BTN_PRIMARY}>
            {editId ? "Simpan Perubahan" : isPrivate ? "Simpan Draf" : "Ajukan Karya"}
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
}
