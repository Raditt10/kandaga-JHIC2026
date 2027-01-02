/** Ornamen pil diagonal untuk latar semua halaman akun; induknya harus `relative overflow-hidden`. */
export default function LatarAuth() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="whitePillBright" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="whitePillMedium" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="whitePillSoft" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.12" />
          </linearGradient>
        </defs>

        <g transform="rotate(-35 250 200)">
          <rect x="-180" y="-140" width="130" height="640" rx="65" fill="url(#whitePillMedium)" />
          <rect x="0" y="-180" width="160" height="740" rx="80" fill="url(#whitePillBright)" />
          <rect x="210" y="-100" width="110" height="520" rx="55" fill="url(#whitePillMedium)" />
          <rect x="360" y="-50" width="75" height="380" rx="37.5" fill="url(#whitePillSoft)" />
        </g>

        <g transform="rotate(-35 1200 700)">
          <rect x="960" y="440" width="80" height="460" rx="40" fill="url(#whitePillSoft)" />
          <rect x="1080" y="340" width="130" height="620" rx="65" fill="url(#whitePillMedium)" />
          <rect x="1250" y="260" width="165" height="760" rx="82.5" fill="url(#whitePillBright)" />
          <rect x="1460" y="320" width="140" height="660" rx="70" fill="url(#whitePillMedium)" />
        </g>
      </svg>
    </div>
  )
}
