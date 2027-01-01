"use client";

/**
 * /bkk/lowongan — BKK membuat lowongan magang dan memutuskan lamaran siswa.
 *
 * Heading outline (design-rules §3):
 *   h1: "Lowongan Magang"
 *     h2: "Lamaran Siswa", "Daftar Lowongan", judul modal
 *
 * Siswa melamar lewat /student?tab=magang. "Teruskan" mencatat bahwa BKK sudah
 * menyampaikan lamaran ke perusahaan; aplikasi tidak mengirim email sendiri.
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import BKKLayout from "@/components/bkk/BKKLayout";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterDropdown } from "@/components/ui/FilterDropdown";
import { AlertCircle, Loader2, Pencil, Plus, Trash2 } from "lucide-react";

type Lamaran = {
  id: string;
  message: string | null;
  status: string;
  bkkNotes: string | null;
  createdAt: string;
  student: {
    userId: string;
    nis: string;
    class: string;
    major: { name: string };
    user: { name: string; email: string };
  };
};

type Lowongan = {
  id: string;
  role: string;
  company: string;
  majorTarget: string;
  type: string;
  location: string;
  status: string;
  quota: string | null;
  deadline: string | null;
  description: string | null;
  applications: Lamaran[];
};

type FormLowongan = Record<
  "role" | "company" | "majorTarget" | "type" | "location" | "status" | "quota" | "deadline" | "description",
  string
>;

const FORM_KOSONG: FormLowongan = {
  role: "", company: "", majorTarget: "Semua", type: "Magang", location: "",
  status: "buka", quota: "", deadline: "", description: "",
};

const STATUS_LOWONGAN: Record<string, { label: string; color: string }> = {
  buka:     { label: "Buka",     color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  terbatas: { label: "Terbatas", color: "bg-amber-100 text-amber-700 border-amber-200" },
  tutup:    { label: "Tutup",    color: "bg-ink-100 text-ink-600 border-ink-150" },
};

const STATUS_LAMARAN: Record<string, { label: string; color: string }> = {
  terkirim:   { label: "Menunggu keputusan",       color: "bg-blue-100 text-blue-700 border-blue-200" },
  diteruskan: { label: "Diteruskan ke perusahaan", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  ditolak:    { label: "Ditolak",                  color: "bg-rose-100 text-rose-700 border-rose-200" },
};

const MIN_CATATAN = 10;

const INPUT =
  "w-full rounded-xl border border-ink-150 px-4 py-2.5 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition";
const LABEL = "block text-sm font-semibold text-ink mb-1.5";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta",
  });
}

async function kirim(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Gagal memproses.");
}

const pesanGalat = (e: unknown) => (e instanceof Error ? e.message : "Gagal memproses.");

function Galat({ children }: { children: string }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800">
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
      {children}
    </div>
  );
}

// ── Modal tambah / ubah lowongan ───────────────────────────────────────────

function FormModal({
  lowongan,
  onClose,
  onSaved,
}: {
  lowongan: Lowongan | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<FormLowongan>(
    lowongan
      ? {
          role: lowongan.role,
          company: lowongan.company,
          majorTarget: lowongan.majorTarget,
          type: lowongan.type,
          location: lowongan.location,
          status: lowongan.status,
          quota: lowongan.quota ?? "",
          deadline: lowongan.deadline?.slice(0, 10) ?? "",
          description: lowongan.description ?? "",
        }
      : FORM_KOSONG
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const field = (key: keyof FormLowongan) => ({
    id: `lowongan-${key}`,
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value })),
    className: INPUT,
  });

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await kirim(
        lowongan ? `/api/bkk/lowongan?id=${lowongan.id}` : "/api/bkk/lowongan",
        lowongan ? "PATCH" : "POST",
        form
      );
      onSaved();
      onClose();
    } catch (err) {
      setError(pesanGalat(err));
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-form-lowongan"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-sm p-4"
    >
      <form
        onSubmit={simpan}
        className="w-full max-w-xl bg-white rounded-2xl border border-ink-150 shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        <h2 id="judul-form-lowongan" className="px-6 pt-6 pb-4 border-b border-ink-150 font-heading text-xl font-bold text-ink">
          {lowongan ? "Ubah Lowongan" : "Tambah Lowongan"}
        </h2>

        <div className="px-6 py-5 grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-y-auto">
          <div>
            <label htmlFor="lowongan-role" className={LABEL}>Posisi <span className="text-rose-500">*</span></label>
            <input {...field("role")} required autoFocus placeholder="Frontend Developer Intern" />
          </div>
          <div>
            <label htmlFor="lowongan-company" className={LABEL}>Perusahaan <span className="text-rose-500">*</span></label>
            <input {...field("company")} required placeholder="PT Mitra Inovasi Nusantara" />
          </div>
          <div>
            <label htmlFor="lowongan-majorTarget" className={LABEL}>Target jurusan</label>
            <select {...field("majorTarget")}>
              <option value="Semua">Semua jurusan</option>
              <option value="RPL">RPL</option>
              <option value="TKJ">TKJ</option>
              <option value="KA">Analis Kimia</option>
            </select>
          </div>
          <div>
            <label htmlFor="lowongan-type" className={LABEL}>Jenis program</label>
            <select {...field("type")}>
              <option>Magang</option>
              <option>PKL</option>
              <option>Kunjungan Industri</option>
            </select>
          </div>
          <div>
            <label htmlFor="lowongan-location" className={LABEL}>Lokasi</label>
            <input {...field("location")} placeholder="Bandung (Hybrid)" />
          </div>
          <div>
            <label htmlFor="lowongan-deadline" className={LABEL}>Batas pendaftaran</label>
            <input type="date" {...field("deadline")} />
          </div>
          <div>
            <label htmlFor="lowongan-status" className={LABEL}>Status</label>
            <select {...field("status")}>
              <option value="buka">Buka</option>
              <option value="terbatas">Terbatas</option>
              <option value="tutup">Tutup</option>
            </select>
          </div>
          {form.status === "terbatas" && (
            <div>
              <label htmlFor="lowongan-quota" className={LABEL}>Kuota</label>
              <input {...field("quota")} placeholder="3 Kuota" />
            </div>
          )}
          <div className="sm:col-span-2">
            <label htmlFor="lowongan-description" className={LABEL}>Deskripsi</label>
            <textarea {...field("description")} rows={4} placeholder="Tugas, syarat, dan durasi program" />
          </div>
          {error && <div className="sm:col-span-2"><Galat>{error}</Galat></div>}
        </div>

        <div className="px-6 py-5 border-t border-ink-150 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex-1 rounded-full border border-ink-150 py-3 text-sm font-semibold text-ink-700 hover:bg-ink-100 disabled:opacity-60 transition-colors"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 rounded-full bg-primary py-3 text-sm font-bold text-white hover:bg-primary-dark disabled:opacity-60 transition-colors"
          >
            {loading ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </form>
    </div>
  );
}

// ── Kartu lamaran + keputusan ──────────────────────────────────────────────

function KartuLamaran({
  lamaran,
  lowongan,
  onDone,
}: {
  lamaran: Lamaran;
  lowongan: Lowongan;
  onDone: () => void;
}) {
  const [catatan, setCatatan] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { student } = lamaran;
  const status = STATUS_LAMARAN[lamaran.status];

  const putuskan = async (action: "teruskan" | "tolak") => {
    if (action === "tolak" && catatan.trim().length < MIN_CATATAN) {
      setError(`Alasan penolakan minimal ${MIN_CATATAN} karakter.`);
      return;
    }
    setLoading(true);
    setError("");
    try {
      await kirim("/api/bkk/lamaran", "PATCH", { id: lamaran.id, action, catatan });
      onDone();
    } catch (err) {
      setError(pesanGalat(err));
      setLoading(false);
    }
  };

  return (
    <li className="p-5 rounded-2xl border border-ink-150 bg-white space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <Link href={`/siswa/${student.userId}`} className="font-semibold text-ink hover:text-primary hover:underline">
            {student.user.name}
          </Link>
          <p className="text-sm text-ink-600">
            {student.class} · {student.major.name} · NIS {student.nis}
          </p>
          <a href={`mailto:${student.user.email}`} className="text-sm text-primary hover:underline">
            {student.user.email}
          </a>
        </div>
        <span className={`px-2.5 py-1 rounded-full border text-xs font-semibold ${status?.color ?? ""}`}>
          {status?.label ?? lamaran.status}
        </span>
      </div>

      <p className="text-sm text-ink-700">
        Melamar <strong className="text-ink">{lowongan.role}</strong> di {lowongan.company} pada {formatDate(lamaran.createdAt)}
      </p>

      {lamaran.message && (
        <p className="text-sm text-ink-700 whitespace-pre-wrap max-w-[65ch] rounded-xl border border-ink-150 bg-ink-100/30 px-4 py-3">
          {lamaran.message}
        </p>
      )}

      {lamaran.status !== "terkirim" ? (
        lamaran.bkkNotes && <p className="text-sm text-ink-600">Catatan BKK: {lamaran.bkkNotes}</p>
      ) : (
        <>
          <div>
            <label htmlFor={`catatan-${lamaran.id}`} className={LABEL}>
              Catatan untuk siswa (wajib jika ditolak)
            </label>
            <textarea
              id={`catatan-${lamaran.id}`}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              rows={2}
              className={INPUT}
            />
          </div>
          {error && <Galat>{error}</Galat>}
          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => putuskan("tolak")}
              className="rounded-full border border-rose-200 bg-rose-50 px-5 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-60 transition-colors"
            >
              Tolak
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => putuskan("teruskan")}
              className="rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
            >
              Teruskan ke Perusahaan
            </button>
          </div>
        </>
      )}
    </li>
  );
}

// ── Halaman ────────────────────────────────────────────────────────────────

export default function BKKLowonganPage() {
  const [items, setItems] = useState<Lowongan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("menunggu");
  // null = modal tertutup, "baru" = tambah, selain itu = ubah
  const [modal, setModal] = useState<Lowongan | "baru" | null>(null);

  const muat = useCallback(async () => {
    try {
      const res = await fetch("/api/bkk/lowongan", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal memuat lowongan.");
      setItems(data.postings);
      setError("");
    } catch (err) {
      setError(pesanGalat(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { muat(); }, [muat]);

  const hapus = async (l: Lowongan) => {
    if (!confirm(`Hapus lowongan "${l.role}" di ${l.company}?`)) return;
    try {
      await kirim(`/api/bkk/lowongan?id=${l.id}`, "DELETE");
      await muat();
    } catch (err) {
      setError(pesanGalat(err));
    }
  };

  const semuaLamaran = items
    .flatMap((l) => l.applications.map((lamaran) => ({ lamaran, lowongan: l })))
    .sort((a, b) => a.lamaran.createdAt.localeCompare(b.lamaran.createdAt));
  const menunggu = semuaLamaran.filter(({ lamaran }) => lamaran.status === "terkirim");
  const tampil = filter === "menunggu" ? menunggu : semuaLamaran;

  return (
    <BKKLayout pageTitle="Lowongan Magang">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-ink tracking-tight">Lowongan Magang</h1>
          <p className="mt-1 text-base text-ink-700 max-w-[65ch]">
            Lowongan yang Anda buat langsung tampil di dashboard siswa. Lamaran siswa masuk ke sini untuk Anda putuskan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModal("baru")}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary px-5 py-3 text-sm font-bold text-white hover:bg-primary-dark transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Tambah Lowongan
        </button>
      </div>

      {error && <div className="mb-4"><Galat>{error}</Galat></div>}

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 text-ink-300 animate-spin" aria-label="Memuat" />
        </div>
      ) : (
        <div className="space-y-8">
          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-heading text-lg font-bold text-ink">Lamaran Siswa</h2>
              <FilterDropdown
                label="Filter"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: "menunggu", label: "Menunggu", count: menunggu.length },
                  { value: "semua", label: "Semua", count: semuaLamaran.length },
                ]}
              />
            </div>
            {tampil.length === 0 ? (
              <div className="bg-white rounded-2xl border border-ink-150">
                <EmptyState
                  compact
                  title={filter === "menunggu" ? "Tidak Ada Lamaran Menunggu" : "Belum Ada Lamaran"}
                  description="Lamaran akan muncul di sini setelah siswa mengajukannya dari dashboard mereka."
                />
              </div>
            ) : (
              <ul className="space-y-3">
                {tampil.map(({ lamaran, lowongan }) => (
                  <KartuLamaran key={lamaran.id} lamaran={lamaran} lowongan={lowongan} onDone={muat} />
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-3 font-heading text-lg font-bold text-ink">Daftar Lowongan</h2>
            {items.length === 0 ? (
              <div className="bg-white rounded-2xl border border-ink-150">
                <EmptyState
                  title="Belum Ada Lowongan"
                  description="Tambahkan lowongan pertama agar siswa bisa mulai melamar."
                  action={{ label: "Tambah Lowongan", onClick: () => setModal("baru") }}
                />
              </div>
            ) : (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {items.map((l) => {
                  const lewat = l.deadline !== null && new Date(l.deadline) < new Date();
                  const s = STATUS_LOWONGAN[lewat ? "tutup" : l.status];
                  return (
                    <li key={l.id} className="p-5 rounded-2xl border border-ink-150 bg-white flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-heading text-base font-bold text-ink">{l.role}</h3>
                          <span className={`px-2.5 py-1 rounded-full border text-xs font-semibold shrink-0 ${s?.color ?? ""}`}>
                            {lewat ? "Lewat batas" : s?.label ?? l.status}
                          </span>
                        </div>
                        <p className="text-sm text-ink-700 mt-0.5">{l.company}</p>
                        <p className="text-sm text-ink-600 mt-1">
                          {[l.type, l.location, `Jurusan: ${l.majorTarget}`].filter(Boolean).join(" · ")}
                        </p>
                        <p className="text-sm text-ink-600">
                          {l.deadline ? `Batas: ${formatDate(l.deadline)}` : "Tanpa batas pendaftaran"} · {l.applications.length} pelamar
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setModal(l)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-ink-150 text-sm font-semibold text-ink-700 hover:bg-ink-100 transition-colors"
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                          Ubah
                        </button>
                        {l.applications.length === 0 && (
                          <button
                            type="button"
                            onClick={() => hapus(l)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-rose-200 text-sm font-semibold text-rose-700 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                            Hapus
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {modal && (
        <FormModal
          lowongan={modal === "baru" ? null : modal}
          onClose={() => setModal(null)}
          onSaved={muat}
        />
      )}
    </BKKLayout>
  );
}
