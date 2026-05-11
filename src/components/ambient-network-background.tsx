export function AmbientNetworkBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_58%_43%,rgba(52,211,153,0.16),transparent_24%),radial-gradient(circle_at_38%_58%,rgba(34,211,238,0.12),transparent_28%)]" />
      <svg
        className="absolute left-1/2 top-1/2 h-[min(78vw,720px)] w-[min(112vw,1080px)] -translate-x-1/2 -translate-y-1/2 opacity-35"
        viewBox="0 0 1080 720"
        preserveAspectRatio="xMidYMid meet"
        fill="none"
      >
        <path
          d="M88 392 C236 288 345 496 505 362 C636 252 766 354 968 238"
          stroke="url(#ambient-cyan)"
          strokeWidth="1.2"
          strokeDasharray="2 18"
          strokeLinecap="round"
        />
        <path
          d="M166 480 C284 434 404 522 536 452 C682 374 762 518 918 448"
          stroke="url(#ambient-emerald)"
          strokeWidth="1"
          strokeDasharray="2 20"
          strokeLinecap="round"
        />
        <path
          d="M206 250 C356 332 430 182 574 284 C706 378 792 214 912 294"
          stroke="url(#ambient-cyan)"
          strokeWidth="0.9"
          strokeDasharray="2 22"
          strokeLinecap="round"
        />
        <g fill="#67e8f9">
          <circle cx="88" cy="392" r="2.5" opacity="0.35" />
          <circle cx="345" cy="496" r="2" opacity="0.28" />
          <circle cx="505" cy="362" r="2.5" opacity="0.42" />
          <circle cx="766" cy="354" r="2" opacity="0.26" />
          <circle cx="968" cy="238" r="2.5" opacity="0.32" />
          <circle cx="536" cy="452" r="2" opacity="0.3" />
          <circle cx="918" cy="448" r="2.5" opacity="0.28" />
          <circle cx="574" cy="284" r="2" opacity="0.36" />
        </g>
        <defs>
          <linearGradient id="ambient-cyan" x1="88" y1="0" x2="968" y2="0" gradientUnits="userSpaceOnUse">
            <stop stopColor="#22d3ee" stopOpacity="0.05" />
            <stop offset="0.5" stopColor="#67e8f9" stopOpacity="0.4" />
            <stop offset="1" stopColor="#34d399" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="ambient-emerald" x1="166" y1="0" x2="918" y2="0" gradientUnits="userSpaceOnUse">
            <stop stopColor="#34d399" stopOpacity="0.04" />
            <stop offset="0.5" stopColor="#34d399" stopOpacity="0.34" />
            <stop offset="1" stopColor="#38bdf8" stopOpacity="0.05" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  )
}
