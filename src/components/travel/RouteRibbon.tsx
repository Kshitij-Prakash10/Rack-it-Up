/**
 * The hero's signature moment: a metro line and a road that draw themselves, then a
 * metro coach and an auto-rickshaw travel between stations named after cities we cover.
 * Pure SVG (SMIL), so it needs no client JS. Under reduced motion (device setting or
 * Settings → Reduce animations) the vehicles stand still at a station instead.
 */

type Pt = readonly [number, number];

/** Smooth metro-map curve: horizontal tangents at every station. */
function through(points: readonly Pt[]): string {
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const k = (x1 - x0) / 2;
    d += ` C${x0 + k},${y0} ${x1 - k},${y1} ${x1},${y1}`;
  }
  return d;
}

const METRO: readonly Pt[] = [[-20, 58], [190, 58], [420, 104], [640, 64], [860, 98], [1020, 70]];
const ROAD: readonly Pt[] = [[-20, 112], [250, 112], [470, 52], [700, 116], [930, 56], [1020, 56]];
/** Station points on the metro line (indexes into METRO) that get a city label. */
const STATIONS = [1, 2, 3, 4] as const;

export function MetroCoach() {
  return (
    <g>
      <rect x="-30" y="-9" width="60" height="18" rx="7" fill="var(--color-metro)" />
      <rect x="-24" y="-5" width="10" height="7" rx="2" fill="#fff" opacity="0.92" />
      <rect x="-10" y="-5" width="10" height="7" rx="2" fill="#fff" opacity="0.92" />
      <rect x="4" y="-5" width="10" height="7" rx="2" fill="#fff" opacity="0.92" />
      <path d="M20 -9 h3 a7 7 0 0 1 7 7 v4 h-10 z" fill="var(--color-auto)" />
      <rect x="-30" y="6" width="60" height="3" rx="1.5" fill="var(--color-ink)" opacity="0.35" />
    </g>
  );
}

export function AutoRickshaw() {
  return (
    <g transform="translate(0 -6)">
      <path d="M-16 6 v-12 q0 -8 9 -8 h12 q11 0 13 12 l2 8 z" fill="var(--color-auto)" stroke="var(--color-ink)" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M-18 -8 q0 -7 8 -7 h16 q7 0 9 7 z" fill="var(--color-ink)" />
      <path d="M2 -6 h7 q4 0 5 5 l1 4 h-13 z" fill="#fff" opacity="0.85" />
      <circle cx="-10" cy="8" r="4.2" fill="var(--color-ink)" />
      <circle cx="13" cy="8" r="4.2" fill="var(--color-ink)" />
      <circle cx="-10" cy="8" r="1.5" fill="var(--color-auto)" />
      <circle cx="13" cy="8" r="1.5" fill="var(--color-auto)" />
    </g>
  );
}

export function Bus() {
  return (
    <g transform="translate(0 -4)">
      <rect x="-24" y="-10" width="48" height="18" rx="5" fill="var(--color-leaf)" />
      <rect x="-19" y="-6" width="9" height="6" rx="1.5" fill="#fff" opacity="0.9" />
      <rect x="-7" y="-6" width="9" height="6" rx="1.5" fill="#fff" opacity="0.9" />
      <rect x="5" y="-6" width="13" height="6" rx="1.5" fill="#fff" opacity="0.9" />
      <circle cx="-13" cy="9" r="3.6" fill="var(--color-ink)" />
      <circle cx="13" cy="9" r="3.6" fill="var(--color-ink)" />
    </g>
  );
}

/** A vehicle that fades in once the lines are drawn, then loops along `path`. */
function Traveller({ path, dur, begin, children }: { path: string; dur: string; begin: string; children: React.ReactNode }) {
  return (
    <g className="sj-motion-only" opacity="0">
      <animate attributeName="opacity" from="0" to="1" begin={begin} dur="0.5s" fill="freeze" />
      <animateMotion path={path} dur={dur} begin={begin} repeatCount="indefinite" rotate="auto" />
      {children}
    </g>
  );
}

export function RouteRibbon({ stops, label, className = "" }: { stops: readonly string[]; label: string; className?: string }) {
  const metro = through(METRO);
  const road = through(ROAD);
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 1000 150"
      preserveAspectRatio="xMidYMid slice"
      className={`block h-[118px] w-full sm:h-[150px] ${className}`}
    >
      {/* Road: a soft carriageway with yellow lane markings. */}
      <path d={road} pathLength={1} className="sj-draw" fill="none" stroke="var(--color-line)" strokeWidth="18" strokeLinecap="round" />
      <path d={road} className="sj-fade-late" fill="none" stroke="var(--color-auto)" strokeWidth="2.5" strokeDasharray="10 12" strokeLinecap="round" />
      {/* Metro line with stations. */}
      <path d={metro} pathLength={1} className="sj-draw" fill="none" stroke="var(--color-metro)" strokeWidth="7" strokeLinecap="round" style={{ animationDelay: "0.35s" }} />
      {STATIONS.map((i, n) => {
        const [x, y] = METRO[i];
        const name = stops[n];
        return (
          <g key={i} className="sj-fade-late" style={{ animationDelay: `${1.1 + n * 0.12}s` }}>
            <circle cx={x} cy={y} r="8" fill="var(--color-card)" stroke="var(--color-metro)" strokeWidth="4" />
            {name ? (
              <text x={x} y={y - 16} textAnchor="middle" className="fill-ink font-display" fontSize="15" fontWeight="800">
                {name}
              </text>
            ) : null}
          </g>
        );
      })}
      <Traveller path={metro} dur="16s" begin="1.6s"><MetroCoach /></Traveller>
      <Traveller path={road} dur="23s" begin="1.9s"><AutoRickshaw /></Traveller>
      <Traveller path={road} dur="23s" begin="13.4s"><Bus /></Traveller>
      {/* Reduced motion: parked at stations. */}
      <g className="sj-still-only">
        <g transform={`translate(${METRO[3][0] - 70} ${METRO[3][1] + 2})`}><MetroCoach /></g>
        <g transform={`translate(${ROAD[3][0] - 60} ${ROAD[3][1]})`}><AutoRickshaw /></g>
      </g>
    </svg>
  );
}
