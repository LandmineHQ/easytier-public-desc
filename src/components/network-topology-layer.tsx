export function NetworkTopologyLayer() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 size-full opacity-70"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <linearGradient id="path-cyan" x1="190" y1="0" x2="1250" y2="0" gradientUnits="userSpaceOnUse">
            <stop stopColor="#22d3ee" stopOpacity="0.05" />
            <stop offset="0.5" stopColor="#34d399" stopOpacity="0.45" />
            <stop offset="1" stopColor="#38bdf8" stopOpacity="0.06" />
          </linearGradient>
          <filter id="node-glow" x="-70%" y="-70%" width="240%" height="240%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <path d="M128 438 C330 328 408 560 600 450 C748 365 802 520 1002 430 C1128 372 1200 392 1320 330" stroke="url(#path-cyan)" strokeWidth="1.4" strokeDasharray="10 18">
          <animate className="motion-reduce:hidden" attributeName="stroke-dashoffset" from="180" to="0" dur="9s" repeatCount="indefinite" />
        </path>
        <path d="M148 590 C320 520 450 635 620 548 C778 466 866 310 1038 378 C1160 426 1234 504 1352 468" stroke="url(#path-cyan)" strokeWidth="1" strokeDasharray="8 20">
          <animate className="motion-reduce:hidden" attributeName="stroke-dashoffset" from="0" to="180" dur="11s" repeatCount="indefinite" />
        </path>
        <path d="M186 274 C368 330 445 212 608 310 C774 410 858 275 1028 286 C1162 294 1230 218 1324 258" stroke="url(#path-cyan)" strokeWidth="0.9" strokeDasharray="6 18">
          <animate className="motion-reduce:hidden" attributeName="stroke-dashoffset" from="140" to="0" dur="13s" repeatCount="indefinite" />
        </path>

        {[
          [170, 438],
          [400, 526],
          [610, 450],
          [820, 492],
          [1010, 430],
          [1270, 354],
          [208, 586],
          [622, 548],
          [1040, 378],
          [1320, 468],
          [230, 284],
          [608, 310],
          [1032, 286],
          [1300, 258],
        ].map(([cx, cy]) => (
          <g key={`${cx}-${cy}`} filter="url(#node-glow)">
            <circle cx={cx} cy={cy} r="8" fill="#06111f" stroke="#67e8f9" strokeOpacity="0.35" />
            <circle cx={cx} cy={cy} r="2.5" fill="#34d399" opacity="0.9" />
          </g>
        ))}
      </svg>
    </div>
  )
}
