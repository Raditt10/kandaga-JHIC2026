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
import {
  BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, CARD, H2, INPUT, LABEL, LINK, LINK_BAHAYA, Loading, Modal, Notice, PageHeader,
  Quote, Status, TABLE, Tabs, TD, TH,
} from "@/components/dashboard/kit";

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

type Tanda = { label: string; tone: "ok" | "tunggu" | "tolak" | "info" | "netral" };

const STATUS_LOWONGAN: Record<string, Tanda> = {
  buka:     { label: "Buka",     tone: "ok" },
  terbatas: { label: "Terbatas", tone: "tunggu" },
  tutup:    { label: "Tutup",    tone: "netral" },
};

const STATUS_LAMARAN: Record<string, Tanda> = {
  terkirim:   { label: "Menunggu keputusan",       tone: "info" },
  diteruskan: { label: "Diteruskan ke perusahaan", tone: "ok" },
  ditolak:    { label: "Ditolak",                  tone: "tolak" },
};

const MIN_CATATAN = 10;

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
    <Modal
      title={lowongan ? "Ubah Lowongan" : "Tambah Lowongan"}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={loading} className={BTN_SECONDARY}>Batal</button>
          <button type="submit" form="form-lowongan" disabled={loading} className={BTN_PRIMARY}>
            {loading ? "Menyimpan…" : "Simpan"}
          </button>
        </>
      }
    >
      <form id="form-lowongan" onSubmit={simpan} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
          {error && <div className="sm:col-span-2"><Notice tone="error">{error}</Notice></div>}
      </form>
    </Modal>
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
    <li className="space-y-4 px-5 py-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <Link href={`/siswa/${student.userId}`} className="text-sm font-semibold text-ink hover:text-primary hover:underline">
            {student.user.name}
          </Link>
          <p className="text-sm text-ink-600">
            {student.class}, {student.major.name}. NIS {student.nis}
          </p>
          <a href={`mailto:${student.user.email}`} className="text-sm text-ink-600 hover:text-primary hover:underline">
            {student.user.email}
          </a>
        </div>
        <Status tone={status?.tone ?? "netral"}>{status?.label ?? lamaran.status}</Status>
      </div>

      <p className="text-sm text-ink-700">
        Melamar <strong className="font-semibold text-ink">{lowongan.role}</strong> di {lowongan.company} pada {formatDate(lamaran.createdAt)}
      </p>

      {lamaran.message && <Quote label="Pesan siswa">{lamaran.message}</Quote>}

      {lamaran.status !== "terkirim" ? (
        lamaran.bkkNotes && <Quote label="Catatan BKK">{lamaran.bkkNotes}</Quote>
      ) : (
        <>
          <div className="max-w-[65ch]">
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
          {error && <Notice tone="error">{error}</Notice>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={loading} onClick={() => putuskan("teruskan")} className={BTN_PRIMARY}>
              Teruskan ke Perusahaan
            </button>
            <button type="button" disabled={loading} onClick={() => putuskan("tolak")} className={BTN_DANGER}>
              Tolak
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
    <BKKLayout>
      <PageHeader
        title="Lowongan Magang"
        description="Lowongan yang Anda buat langsung tampil di dashboard siswa. Lamarannya masuk ke sini untuk diputuskan."
        actions={
          <button type="button" onClick={() => setModal("baru")} className={BTN_PRIMARY}>Tambah Lowongan</button>
        }
      />

      {error && <Notice tone="error">{error}</Notice>}

      {loading ? (
        <Loading />
      ) : (
        <>
          <section className="space-y-4">
            <h2 className={H2}>Daftar lowongan</h2>
            {items.length === 0 ? (
              <div className={CARD}>
                <EmptyState
                  compact
                  title="Belum ada lowongan"
                  description="Tambahkan lowongan pertama agar siswa bisa mulai melamar."
                />
              </div>
            ) : (
              <div className={`${CARD} overflow-x-auto`}>
                <table className={TABLE}>
                  <thead>
                    <tr>
                      <th className={TH}>Posisi</th>
                      <th className={`${TH} hidden md:table-cell`}>Program</th>
                      <th className={`${TH} hidden lg:table-cell`}>Batas pendaftaran</th>
                      <th className={`${TH} hidden sm:table-cell`}>Pelamar</th>
                      <th className={`${TH} hidden sm:table-cell`}>Status</th>
                      <th className={TH} aria-label="Aksi"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-150">
                    {items.map((l) => {
                      const lewat = l.deadline !== null && new Date(l.deadline) < new Date();
                      const s = STATUS_LOWONGAN[lewat ? "tutup" : l.status];
                      const status = <Status tone={s?.tone ?? "netral"}>{lewat ? "Lewat batas" : s?.label ?? l.status}</Status>;
                      return (
                        <tr key={l.id}>
                          <td className={TD}>
                            <p className="font-medium text-ink">{l.role}</p>
                            <p className="text-ink-600">{l.company}</p>
                            <div className="mt-1 sm:hidden">{status}</div>
                          </td>
                          <td className={`${TD} hidden md:table-cell`}>
                            <p>{l.type}{l.location && `, ${l.location}`}</p>
                            <p className="text-ink-600">Jurusan {l.majorTarget}</p>
                          </td>
                          <td className={`${TD} hidden lg:table-cell`}>{l.deadline ? formatDate(l.deadline) : "Tanpa batas"}</td>
                          <td className={`${TD} hidden tabular-nums sm:table-cell`}>{l.applications.length}</td>
                          <td className={`${TD} hidden sm:table-cell`}>{status}</td>
                          <td className={`${TD} text-right`}>
                            <div className="flex flex-col items-end gap-4 sm:flex-row sm:justify-end">
                              <button type="button" onClick={() => setModal(l)} className={LINK}>Ubah</button>
                              {l.applications.length === 0 && (
                                <button
                                  type="button"
                                  onClick={() => hapus(l)}
                                  className={LINK_BAHAYA}
                                >
                                  Hapus
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className={H2}>Lamaran siswa</h2>
            <Tabs
              label="Filter lamaran"
              value={filter}
              onChange={setFilter}
              options={[
                { value: "menunggu", label: "Perlu keputusan", count: menunggu.length },
                { value: "semua", label: "Semua", count: semuaLamaran.length },
              ]}
            />
            <div className={CARD}>
              {tampil.length === 0 ? (
                <EmptyState
                  compact
                  title={filter === "menunggu" ? "Tidak ada lamaran menunggu" : "Belum ada lamaran"}
                  description="Lamaran muncul di sini setelah siswa mengajukannya dari dashboard mereka."
                />
              ) : (
                <ul className="divide-y divide-ink-150">
                  {tampil.map(({ lamaran, lowongan }) => (
                    <KartuLamaran key={lamaran.id} lamaran={lamaran} lowongan={lowongan} onDone={muat} />
                  ))}
                </ul>
              )}
            </div>
          </section>
        </>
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
