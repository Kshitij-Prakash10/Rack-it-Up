import type { Region } from "@/features/explore/shared";

interface Palette {
  bgFrom: string;
  bgTo: string;
  accent: string;
  ridgeA: string;
  ridgeB: string;
  glow: string;
}

const PALETTES: Record<Region, Palette> = {
  north: {
    bgFrom: "#10213d",
    bgTo: "#25578f",
    accent: "#7cc2ff",
    ridgeA: "#1b3a63",
    ridgeB: "#0f2340",
    glow: "#ffd479",
  },
  central: {
    bgFrom: "#381c14",
    bgTo: "#8a4224",
    accent: "#ffb26b",
    ridgeA: "#5c2a18",
    ridgeB: "#2b130d",
    glow: "#ffcf70",
  },
  east: {
    bgFrom: "#0c2b2c",
    bgTo: "#136860",
    accent: "#6ee0c8",
    ridgeA: "#0f4743",
    ridgeB: "#082422",
    glow: "#ffe194",
  },
  west: {
    bgFrom: "#36220a",
    bgTo: "#8c5b10",
    accent: "#ffd25a",
    ridgeA: "#5e3c0c",
    ridgeB: "#291a06",
    glow: "#fff0b3",
  },
  south: {
    bgFrom: "#2e122b",
    bgTo: "#732356",
    accent: "#ff9cc8",
    ridgeA: "#4a173b",
    ridgeB: "#220c1f",
    glow: "#ffd38a",
  },
  northeast: {
    bgFrom: "#0d291a",
    bgTo: "#165c36",
    accent: "#7de6a3",
    ridgeA: "#124228",
    ridgeB: "#081f12",
    glow: "#d9f99d",
  },
  islands: {
    bgFrom: "#151238",
    bgTo: "#37287d",
    accent: "#b5a6ff",
    ridgeA: "#241b59",
    ridgeB: "#100d2b",
    glow: "#7ef2e2",
  },
};

/**
 * Lightweight, region-themed editorial vector header for Explore destination cards.
 * Pure inline SVG — zero external requests, zero broken images, crisp at any DPR.
 */
export function RegionIllustration({
  region,
  category,
  className = "h-24 w-full",
}: {
  region: Region;
  category?: string;
  className?: string;
}) {
  const p = PALETTES[region];
  const gradId = `rg-bg-${region}-${category ?? "std"}`;

  return (
    <svg
      viewBox="0 0 320 96"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={`block ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={p.bgFrom} />
          <stop offset="100%" stopColor={p.bgTo} />
        </linearGradient>
      </defs>

      <rect width="320" height="96" fill={`url(#${gradId})`} />

      {/* Subtle sun / moon orb */}
      <circle cx="268" cy="24" r="14" fill={p.glow} opacity="0.22" />
      <circle cx="268" cy="24" r="7" fill={p.glow} opacity="0.72" />

      {/* Region-specific silhouette */}
      {region === "north" && (
        <>
          <path d="M0 96 L58 38 L108 72 L166 24 L224 68 L272 34 L320 68 L320 96 Z" fill={p.ridgeA} />
          <path d="M166 24 L152 44 L164 40 L176 46 L181 39 Z" fill="#ffffff" opacity="0.32" />
          <path d="M58 38 L47 52 L57 49 L67 54 Z" fill="#ffffff" opacity="0.24" />
          <path d="M0 96 L44 66 L104 82 L182 58 L254 80 L320 62 L320 96 Z" fill={p.ridgeB} />
        </>
      )}

      {region === "central" && (
        <>
          <path d="M0 96 L0 64 Q80 50 160 66 T320 58 L320 96 Z" fill={p.ridgeA} />
          {/* Sandstone fort skyline */}
          <path
            d="M178 66 V46 H192 V40 Q204 30 216 40 V46 H232 V38 Q242 29 252 38 V46 H266 V66 Z"
            fill={p.ridgeB}
          />
          <path d="M0 96 L0 74 Q110 66 210 78 T320 72 L320 96 Z" fill={p.ridgeB} />
        </>
      )}

      {region === "east" && (
        <>
          <path d="M0 96 L0 62 Q90 48 180 64 T320 56 L320 96 Z" fill={p.ridgeA} />
          {/* Temple shikhara silhouette */}
          <path d="M214 68 L224 34 L232 24 L240 34 L250 68 Z" fill={p.ridgeB} />
          <circle cx="232" cy="21" r="3" fill={p.glow} opacity="0.7" />
          {/* River ripples */}
          <path d="M0 78 Q80 72 160 78 T320 76 L320 96 L0 96 Z" fill={p.ridgeB} />
          <path d="M28 84 H92 M118 88 H186 M224 84 H284" stroke={p.accent} strokeWidth="1.5" strokeLinecap="round" opacity="0.45" />
        </>
      )}

      {region === "west" && (
        <>
          <path d="M0 96 L0 60 Q95 38 190 62 T320 50 L320 96 Z" fill={p.ridgeA} />
          {/* Stepwell / coastal archway */}
          <path d="M196 74 V44 H256 V74 H244 V56 Q226 44 208 56 V74 Z" fill={p.ridgeB} />
          <path d="M0 96 L0 74 Q120 62 240 76 L320 70 L320 96 Z" fill={p.ridgeB} />
        </>
      )}

      {region === "south" && (
        <>
          <path d="M0 96 L0 64 Q85 52 175 66 T320 58 L320 96 Z" fill={p.ridgeA} />
          {/* Gopuram + palms */}
          <path d="M206 70 L214 40 H238 L246 70 Z" fill={p.ridgeB} />
          <path d="M218 40 L226 28 L234 40 Z" fill={p.ridgeB} />
          <path d="M74 78 Q72 58 64 48" stroke={p.ridgeB} strokeWidth="3" fill="none" />
          <path d="M64 48 Q52 44 46 52 M64 48 Q58 38 72 40 M64 48 Q76 44 80 54" stroke={p.accent} strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.65" />
          <path d="M0 78 Q100 72 200 80 T320 76 L320 96 L0 96 Z" fill={p.ridgeB} />
        </>
      )}

      {region === "northeast" && (
        <>
          {/* Misty terraced hills */}
          <path d="M0 96 L0 54 Q70 32 145 56 T320 44 L320 96 Z" fill={p.ridgeA} />
          <path d="M0 68 Q95 54 195 70 T320 62" stroke={p.accent} strokeWidth="1.5" fill="none" opacity="0.35" />
          <path d="M0 96 L0 72 Q105 58 210 74 T320 68 L320 96 Z" fill={p.ridgeB} />
        </>
      )}

      {region === "islands" && (
        <>
          {/* Lagoon horizon & island */}
          <path d="M0 66 Q160 58 320 66 L320 96 L0 96 Z" fill={p.ridgeA} />
          <path d="M160 66 Q205 42 252 66 Z" fill={p.ridgeB} />
          <path d="M212 52 Q216 38 224 32" stroke={p.accent} strokeWidth="2.2" fill="none" opacity="0.7" />
          <path d="M224 32 Q212 28 206 34 M224 32 Q232 26 240 34" stroke={p.accent} strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.7" />
          <path d="M18 78 Q66 74 114 78 M148 84 Q202 80 256 84" stroke={p.glow} strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.45" />
        </>
      )}

      {/* Subtle decorative contour line */}
      <path d="M0 88 Q160 80 320 88" stroke={p.accent} strokeWidth="1" fill="none" opacity="0.22" />
    </svg>
  );
}
