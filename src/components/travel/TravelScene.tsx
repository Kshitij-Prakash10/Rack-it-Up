import type { ReactNode } from "react";

/** Sleek theme-matched SVG jet plane (pointing right along +X for rotate="auto"). */
function Plane() {
  return (
    <g>
      {/* Tail fin */}
      <path d="M-16 -2 L-21 -10 L-14 -9 L-10 -2 Z" fill="var(--color-auto)" stroke="var(--color-ink)" strokeWidth="1.3" strokeLinejoin="round" />
      {/* Back wing */}
      <path d="M-4 -2 L-10 -12 L-3 -12 L4 -2 Z" fill="var(--color-metro)" opacity="0.7" />
      {/* Fuselage */}
      <path d="M-17 0 Q-17 -4 -8 -4 H10 Q18 -4 22 0 Q18 4 10 4 H-10 Q-17 4 -17 0 Z" fill="var(--color-card)" stroke="var(--color-ink)" strokeWidth="1.6" />
      {/* Cockpit window */}
      <path d="M11 -2.5 H16 Q18.5 -1.5 18 0.5 H11 Z" fill="var(--color-metro)" />
      {/* Cabin windows */}
      <circle cx="-6" cy="-0.5" r="1.1" fill="var(--color-metro)" />
      <circle cx="-1.5" cy="-0.5" r="1.1" fill="var(--color-metro)" />
      <circle cx="3" cy="-0.5" r="1.1" fill="var(--color-metro)" />
      <circle cx="7.5" cy="-0.5" r="1.1" fill="var(--color-metro)" />
      {/* Front wing */}
      <path d="M-1 2 L-10 12 L-3 12 L7 2 Z" fill="var(--color-metro)" stroke="var(--color-ink)" strokeWidth="1.3" strokeLinejoin="round" />
    </g>
  );
}

/** 3-car Indian Metro train matching the theme tokens. */
function MetroTrain() {
  return (
    <g transform="translate(0 -6)">
      {/* Couplers */}
      <rect x="-42" y="-1" width="84" height="3" fill="var(--color-ink)" opacity="0.5" />
      {/* Rear car */}
      <rect x="-54" y="-9" width="32" height="16" rx="5" fill="var(--color-metro)" stroke="var(--color-ink)" strokeWidth="1.5" />
      <rect x="-49" y="-5" width="9" height="6" rx="1.5" fill="#fff" opacity="0.92" />
      <rect x="-36" y="-5" width="9" height="6" rx="1.5" fill="#fff" opacity="0.92" />
      <line x1="-54" y1="3.5" x2="-22" y2="3.5" stroke="var(--color-auto)" strokeWidth="2.2" />
      {/* Middle car */}
      <rect x="-18" y="-9" width="34" height="16" rx="4" fill="var(--color-metro)" stroke="var(--color-ink)" strokeWidth="1.5" />
      <rect x="-13" y="-5" width="10" height="6" rx="1.5" fill="#fff" opacity="0.92" />
      <rect x="1" y="-5" width="10" height="6" rx="1.5" fill="#fff" opacity="0.92" />
      <line x1="-18" y1="3.5" x2="16" y2="3.5" stroke="var(--color-auto)" strokeWidth="2.2" />
      {/* Front nose car */}
      <path d="M20 -9 H44 Q54 -9 56 1 V3 Q56 7 50 7 H20 Z" fill="var(--color-metro)" stroke="var(--color-ink)" strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="24" y="-5" width="10" height="6" rx="1.5" fill="#fff" opacity="0.92" />
      <path d="M38 -5 H46 Q51 -5 52.5 1 H38 Z" fill="var(--color-auto)" />
      {/* Warm dark-mode headlight cone */}
      <polygon points="55,1 86,-6 86,9 55,4" fill="var(--color-auto)" className="sj-night-headlight" />
      <line x1="20" y1="3.5" x2="55" y2="3.5" stroke="var(--color-auto)" strokeWidth="2.2" />
    </g>
  );
}

/** Bengaluru yellow-and-green Auto-Rickshaw silhouette. */
function AutoVehicle() {
  return (
    <g transform="translate(0 -6)">
      {/* Warm dark-mode headlight cone */}
      <polygon points="16,0 44,-6 44,6 16,3" fill="var(--color-auto)" className="sj-night-headlight" />
      <path d="M-14 5 V-5 Q-14 -12 -6 -12 H5 Q13 -12 15 -2 L17 5 Z" fill="var(--color-auto)" stroke="var(--color-ink)" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M-14 0 H16.5 V5 H-14 Z" fill="var(--color-leaf)" />
      <path d="M-14 0 H16.5" stroke="var(--color-ink)" strokeWidth="1.3" />
      <path d="M3 -10 H9.5 L12.5 -2 H3 Z" fill="#fff" opacity="0.9" />
      <circle cx="-8.5" cy="6.5" r="3.4" fill="var(--color-ink)" />
      <circle cx="10.5" cy="6.5" r="3.4" fill="var(--color-ink)" />
      <circle cx="-8.5" cy="6.5" r="1.2" fill="var(--color-auto)" />
      <circle cx="10.5" cy="6.5" r="1.2" fill="var(--color-auto)" />
    </g>
  );
}

/** City transit bus. */
function CityBus() {
  return (
    <g transform="translate(0 -6)">
      <rect x="-22" y="-11" width="44" height="17" rx="4.5" fill="var(--color-bus)" stroke="var(--color-ink)" strokeWidth="1.5" />
      <rect x="-17" y="-7" width="8" height="6" rx="1.5" fill="#fff" opacity="0.92" />
      <rect x="-6" y="-7" width="8" height="6" rx="1.5" fill="#fff" opacity="0.92" />
      <rect x="5" y="-7" width="12" height="6" rx="1.5" fill="#fff" opacity="0.92" />
      <line x1="-22" y1="2" x2="22" y2="2" stroke="var(--color-auto)" strokeWidth="2" />
      <circle cx="-12" cy="7" r="3.2" fill="var(--color-ink)" />
      <circle cx="12" cy="7" r="3.2" fill="var(--color-ink)" />
    </g>
  );
}

function Glide({ path, dur, begin = "0s", children }: { path: string; dur: string; begin?: string; children: ReactNode }) {
  return (
    <g className="sj-travel-motion">
      <animateMotion path={path} dur={dur} begin={begin} repeatCount="indefinite" rotate="auto" />
      {children}
    </g>
  );
}

export type TravelSceneVariant = "sky" | "full" | "rail" | "road";

/**
 * Theme-matched, zero-JS SVG travel motion (plane, metro train, auto-rickshaw, bus).
 * Stops cleanly as a parked illustration under prefers-reduced-motion and data-motion="reduce".
 */
export function TravelScene({
  variant = "full",
  className = "",
}: {
  variant?: TravelSceneVariant;
  className?: string;
}) {
  if (variant === "sky") {
    const skyPath = "M -40 46 Q 220 8, 500 32 T 1040 18";
    return (
      <svg aria-hidden="true" viewBox="0 0 1000 64" preserveAspectRatio="xMidYMid slice" className={`pointer-events-none block w-full ${className}`}>
        {/* Delicate sky cloud wisps */}
        <g fill="var(--color-metro)" opacity="0.08">
          <rect x="82" y="10" width="54" height="8" rx="4" />
          <rect x="330" y="42" width="68" height="9" rx="4.5" />
          <rect x="650" y="12" width="58" height="8" rx="4" />
          <rect x="875" y="38" width="48" height="7" rx="3.5" />
        </g>
        <path
          d={skyPath}
          fill="none"
          stroke="var(--color-metro)"
          strokeWidth="2"
          strokeDasharray="6 10"
          strokeLinecap="round"
          opacity="0.35"
          className="sj-contrail"
        />
        <circle cx="140" cy="27" r="3.5" fill="var(--color-auto)" opacity="0.7" />
        <circle cx="500" cy="32" r="4" fill="var(--color-metro)" opacity="0.55" />
        <circle cx="840" cy="22" r="3.5" fill="var(--color-leaf)" opacity="0.65" />
        <Glide path={skyPath} dur="17s">
          <Plane />
        </Glide>
        <g className="sj-travel-still" transform="translate(500 32)">
          <Plane />
        </g>
      </svg>
    );
  }

  if (variant === "rail") {
    const railPath = "M -70 30 H 1070";
    return (
      <svg aria-hidden="true" viewBox="0 0 1000 46" preserveAspectRatio="xMidYMid slice" className={`pointer-events-none block w-full ${className}`}>
        <path d={railPath} fill="none" stroke="var(--color-metro)" strokeWidth="5" opacity="0.28" strokeLinecap="round" />
        {[160, 420, 680, 880].map((cx) => (
          <circle key={cx} cx={cx} cy={30} r="5" fill="var(--color-card)" stroke="var(--color-metro)" strokeWidth="2.5" />
        ))}
        <Glide path={railPath} dur="14s">
          <MetroTrain />
        </Glide>
        <g className="sj-travel-still" transform="translate(500 30)">
          <MetroTrain />
        </g>
      </svg>
    );
  }

  if (variant === "road") {
    const roadPath = "M -50 32 H 1050";
    return (
      <svg aria-hidden="true" viewBox="0 0 1000 46" preserveAspectRatio="xMidYMid slice" className={`pointer-events-none block w-full ${className}`}>
        <path d={roadPath} fill="none" stroke="var(--color-line)" strokeWidth="14" strokeLinecap="round" />
        <path d={roadPath} fill="none" stroke="var(--color-auto)" strokeWidth="2" strokeDasharray="10 12" strokeLinecap="round" opacity="0.85" />
        <Glide path={roadPath} dur="16s">
          <AutoVehicle />
        </Glide>
        <Glide path={roadPath} dur="21s" begin="-9s">
          <CityBus />
        </Glide>
        <g className="sj-travel-still" transform="translate(380 32)">
          <AutoVehicle />
        </g>
      </svg>
    );
  }

  // "full": Sky plane + Metro rail + Auto/Bus road panorama
  const skyPath = "M -40 34 Q 260 6, 520 26 T 1040 16";
  const railPath = "M -70 68 C 220 68, 300 54, 520 58 S 780 72, 1070 62";
  const roadPath = "M -50 104 C 240 104, 340 94, 540 98 S 820 106, 1050 100";

  return (
    <svg aria-hidden="true" viewBox="0 0 1000 122" preserveAspectRatio="xMidYMid slice" className={`pointer-events-none block w-full ${className}`}>
      {/* Delicate sky cloud wisps */}
      <g fill="var(--color-metro)" opacity="0.08">
        <rect x="90" y="8" width="56" height="8" rx="4" />
        <rect x="380" y="18" width="64" height="8" rx="4" />
        <rect x="720" y="9" width="52" height="7" rx="3.5" />
      </g>
      {/* Sky flight path */}
      <path d={skyPath} fill="none" stroke="var(--color-metro)" strokeWidth="1.8" strokeDasharray="5 10" strokeLinecap="round" opacity="0.32" className="sj-contrail" />
      {/* Metro rail */}
      <path d={railPath} fill="none" stroke="var(--color-metro)" strokeWidth="5" opacity="0.3" strokeLinecap="round" />
      {[180, 440, 700, 900].map((cx, i) => (
        <circle key={cx} cx={cx} cy={i % 2 === 0 ? 64 : 59} r="5.5" fill="var(--color-card)" stroke="var(--color-metro)" strokeWidth="2.8" />
      ))}
      {/* Road carriageway */}
      <path d={roadPath} fill="none" stroke="var(--color-line)" strokeWidth="14" strokeLinecap="round" />
      <path d={roadPath} fill="none" stroke="var(--color-auto)" strokeWidth="2.2" strokeDasharray="10 12" strokeLinecap="round" opacity="0.85" />

      {/* Animated vehicles */}
      <Glide path={skyPath} dur="18s">
        <Plane />
      </Glide>
      <Glide path={railPath} dur="15s" begin="-4s">
        <MetroTrain />
      </Glide>
      <Glide path={roadPath} dur="19s" begin="-2s">
        <AutoVehicle />
      </Glide>
      <Glide path={roadPath} dur="24s" begin="-13s">
        <CityBus />
      </Glide>

      {/* Reduced-motion parked illustration */}
      <g className="sj-travel-still">
        <g transform="translate(260 22)"><Plane /></g>
        <g transform="translate(520 58)"><MetroTrain /></g>
        <g transform="translate(360 98)"><AutoVehicle /></g>
        <g transform="translate(760 102)"><CityBus /></g>
      </g>
    </svg>
  );
}
