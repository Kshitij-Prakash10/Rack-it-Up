/**
 * Coherent original SVG travel composition for the Finals landing hero:
 * evening Indian skyline silhouette, curved flight arc with plane, elevated metro train,
 * foreground auto-rickshaw, and glowing destination pins.
 * Renders a crisp static illustration under prefers-reduced-motion and data-motion="reduce".
 */
export function HeroComposition({ className = "" }: { className?: string }) {
  const flightPath = "M -30 54 Q 260 4, 540 34 T 1030 18";
  const metroPath = "M -80 108 H 1080";
  const autoPath = "M -40 134 H 1040";

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1000 148"
      preserveAspectRatio="xMidYMax slice"
      className={`pointer-events-none block w-full select-none ${className}`}
    >
      <defs>
        <linearGradient id="sj-skyline-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#86B4FF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#0B1228" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="sj-arc-stroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFB547" stopOpacity="0.2" />
          <stop offset="50%" stopColor="#55DDC7" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#B7A1FF" stopOpacity="0.25" />
        </linearGradient>
      </defs>

      {/* Subtle stars / evening atmosphere */}
      <g fill="#F5F7FF" opacity="0.35">
        <circle cx="96" cy="18" r="1.2" />
        <circle cx="242" cy="12" r="1.4" />
        <circle cx="430" cy="22" r="1.1" />
        <circle cx="670" cy="14" r="1.5" />
        <circle cx="810" cy="26" r="1.2" />
        <circle cx="924" cy="15" r="1.3" />
      </g>

      {/* Curved flight route */}
      <path
        d={flightPath}
        fill="none"
        stroke="url(#sj-arc-stroke)"
        strokeWidth="2"
        strokeDasharray="6 9"
        strokeLinecap="round"
        className="sj-contrail"
      />

      {/* Evening Indian skyline silhouette: heritage arch, dome, modern tech towers & palms */}
      <path
        d="M0 148 V116 H48 V92 H64 V116 H92 V86 C92 78 108 78 108 86 V116 H142 V98 H168 V74 H196 V98 H228 V112 H258 V88 Q276 62 294 88 V112 H330 V82 H354 V66 H374 V82 H396 V112 H450 V94 H486 V70 L504 54 L522 70 V94 H558 V112 H612 V88 H644 V64 H676 V88 H710 V112 H748 V86 Q768 68 788 86 V112 H830 V78 H860 V96 H892 V72 H922 V96 H960 V110 H1000 V148 Z"
        fill="url(#sj-skyline-fill)"
      />

      {/* Destination pins anchored on key skyline hubs */}
      <g>
        {[
          { x: 276, y: 72, fill: "#FFB547" },
          { x: 504, y: 50, fill: "#55DDC7" },
          { x: 768, y: 74, fill: "#B7A1FF" },
        ].map((pin) => (
          <g key={pin.x} transform={`translate(${pin.x} ${pin.y})`}>
            <circle cx="0" cy="0" r="9" fill={pin.fill} opacity="0.18" />
            <path d="M0 -8 C4.2 -8 7 -5 7 -1.5 C7 2.8 0 8.5 0 8.5 C0 8.5 -7 2.8 -7 -1.5 C-7 -5 -4.2 -8 0 -8 Z" fill={pin.fill} />
            <circle cx="0" cy="-1.8" r="2.3" fill="#0B1228" />
          </g>
        ))}
      </g>

      {/* Elevated metro viaduct */}
      <g stroke="#B7A1FF" strokeOpacity="0.32" strokeWidth="3.5">
        <line x1="0" y1="111" x2="1000" y2="111" />
      </g>
      <g fill="#B7A1FF" fillOpacity="0.18">
        {[120, 280, 440, 600, 760, 920].map((x) => (
          <rect key={x} x={x} y="112" width="6" height="24" rx="2" />
        ))}
      </g>

      {/* Foreground city road */}
      <line x1="0" y1="138" x2="1000" y2="138" stroke="#F5F7FF" strokeOpacity="0.14" strokeWidth="10" />
      <line x1="0" y1="138" x2="1000" y2="138" stroke="#FFB547" strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="10 14" />

      {/* Animated plane on curved route */}
      <g className="sj-travel-motion">
        <animateMotion path={flightPath} dur="18s" repeatCount="indefinite" rotate="auto" />
        <HeroPlane />
      </g>

      {/* Animated 3-car metro train */}
      <g className="sj-travel-motion">
        <animateMotion path={metroPath} dur="16s" begin="-3s" repeatCount="indefinite" />
        <HeroMetro />
      </g>

      {/* Animated auto-rickshaw */}
      <g className="sj-travel-motion">
        <animateMotion path={autoPath} dur="20s" begin="-7s" repeatCount="indefinite" />
        <HeroAuto />
      </g>

      {/* Static reduced-motion fallback */}
      <g className="sj-travel-still">
        <g transform="translate(340 28) rotate(3)"><HeroPlane /></g>
        <g transform="translate(520 108)"><HeroMetro /></g>
        <g transform="translate(240 134)"><HeroAuto /></g>
      </g>
    </svg>
  );
}

function HeroPlane() {
  return (
    <g>
      <path d="M-13 -1.5 L-17 -7.5 L-11 -6.5 L-8 -1.5 Z" fill="#FFB547" />
      <path d="M-14 0 Q-14 -3 -6 -3 H8 Q14 -3 17 0 Q14 3 8 3 H-8 Q-14 3 -14 0 Z" fill="#F5F7FF" />
      <path d="M-1 1.5 L-8 9.5 L-2.5 9.5 L5.5 1.5 Z" fill="#55DDC7" />
    </g>
  );
}

function HeroMetro() {
  return (
    <g transform="translate(0 -5)">
      <rect x="-46" y="-7" width="28" height="12" rx="4" fill="#B7A1FF" />
      <rect x="-15" y="-7" width="30" height="12" rx="3" fill="#B7A1FF" />
      <path d="M18 -7 H38 Q46 -7 48 1 V2 Q48 5 43 5 H18 Z" fill="#B7A1FF" />
      <g fill="#0B1228" opacity="0.82">
        <rect x="-41" y="-4" width="7" height="4.5" rx="1" />
        <rect x="-30" y="-4" width="7" height="4.5" rx="1" />
        <rect x="-10" y="-4" width="8" height="4.5" rx="1" />
        <rect x="2" y="-4" width="8" height="4.5" rx="1" />
        <rect x="22" y="-4" width="8" height="4.5" rx="1" />
      </g>
      <path d="M33 -4 H40 Q44 -4 45 1 H33 Z" fill="#FFB547" />
      <line x1="-46" y1="2.5" x2="47" y2="2.5" stroke="#55DDC7" strokeWidth="1.8" />
    </g>
  );
}

function HeroAuto() {
  return (
    <g transform="translate(0 -4)">
      <path d="M-11 4 V-4 Q-11 -9 -4 -9 H4 Q10 -9 12 -1 L13 4 Z" fill="#FFB547" />
      <path d="M-11 0 H12.5 V4 H-11 Z" fill="#087A50" />
      <path d="M2 -7.5 H7.5 L10 -1 H2 Z" fill="#F5F7FF" opacity="0.9" />
      <circle cx="-6.5" cy="5.2" r="2.6" fill="#0B1228" stroke="#F5F7FF" strokeWidth="0.9" />
      <circle cx="8" cy="5.2" r="2.6" fill="#0B1228" stroke="#F5F7FF" strokeWidth="0.9" />
    </g>
  );
}
