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
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${WARNA[b.tier] ?? WARNA.silver}`}
    >
      {b.nama}
    </span>
  ))
}
