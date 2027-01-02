import { Medal } from "lucide-react"

export type Badge = { tier: string; nama: string }

const WARNA: Record<string, string> = {
  gold: "bg-amber-100 text-amber-800 border-amber-300",
  silver: "bg-slate-100 text-slate-700 border-slate-300",
  bronze: "bg-orange-100 text-orange-800 border-orange-300",
  industri: "bg-emerald-100 text-emerald-800 border-emerald-300",
}

/** Badge dari guru dan BKK pada sebuah karya. */
export default function BadgeKarya({ badges }: { badges?: Badge[] }) {
  return badges?.map((b) => (
    <span
      key={b.tier}
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${WARNA[b.tier] ?? WARNA.silver}`}
    >
      <Medal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {b.nama}
    </span>
  ))
}
