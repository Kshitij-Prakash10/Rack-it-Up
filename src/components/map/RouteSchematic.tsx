import { layoutSchematic, formatKmShort, truncateLabel, type LatLon } from "./geometry";

export const SCHEMATIC_W = 320;
export const SCHEMATIC_H = 200;
const PAD = 48;

/**
 * Built-in, tile-free sketch of a leg: both endpoints placed by projected lat/lng (north up),
 * a dashed straight line, a north arrow and a scale bar. Pure SVG, safe to server-render;
 * it is the loading placeholder and the fallback when map tiles fail.
 */
export function RouteSchematic({
  from,
  to,
  fromLabel,
  toLabel,
  north,
}: {
  from: LatLon;
  to: LatLon;
  fromLabel: string;
  toLabel: string;
  north: string;
}) {
  const l = layoutSchematic(from, to, SCHEMATIC_W, SCHEMATIC_H, PAD);
  const label = (p: { x: number; y: number }, text: string, other: { y: number }) => {
    const anchor = p.x < SCHEMATIC_W * 0.3 ? "start" : p.x > SCHEMATIC_W * 0.7 ? "end" : "middle";
    const dx = anchor === "start" ? -8 : anchor === "end" ? 8 : 0;
    // The upper point is labelled above, the lower one below, so the two labels never collide.
    const dy = Math.abs(p.y - other.y) < 24 || p.y < other.y ? -14 : 24;
    return (
      <text
        x={p.x + dx}
        y={p.y + dy}
        textAnchor={anchor}
        fontSize={12}
        fontWeight={600}
        fill="var(--sj-ink)"
        stroke="var(--sj-card)"
        strokeWidth={4}
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {truncateLabel(text)}
      </text>
    );
  };
  const grid: number[] = [];
  for (let i = 1; i < 8; i++) grid.push(i);
  return (
    <svg
      viewBox={`0 0 ${SCHEMATIC_W} ${SCHEMATIC_H}`}
      preserveAspectRatio="xMidYMid meet"
      className="h-full w-full"
      aria-hidden="true"
      focusable="false"
      data-testid="route-schematic"
    >
      <rect width={SCHEMATIC_W} height={SCHEMATIC_H} fill="var(--sj-map)" />
      <g stroke="var(--sj-line)" strokeWidth={1}>
        {grid.map((i) => (
          <line key={`v${i}`} x1={(SCHEMATIC_W * i) / 8} y1={0} x2={(SCHEMATIC_W * i) / 8} y2={SCHEMATIC_H} />
        ))}
        {grid.slice(0, 4).map((i) => (
          <line key={`h${i}`} x1={0} y1={(SCHEMATIC_H * i) / 5} x2={SCHEMATIC_W} y2={(SCHEMATIC_H * i) / 5} />
        ))}
      </g>
      {/* North arrow */}
      <g transform="translate(18 14)" fill="var(--sj-ink-soft)">
        <path d="M0 22 L6 2 L12 22 L6 17 Z" />
        <text x={6} y={36} textAnchor="middle" fontSize={11} fontWeight={700}>
          {north}
        </text>
      </g>
      {/* Scale bar */}
      <g transform={`translate(14 ${SCHEMATIC_H - 14})`} stroke="var(--sj-ink-soft)" strokeWidth={2} fill="none">
        <path d={`M0 -5 V0 H${l.scaleUnits.toFixed(1)} V-5`} />
        <text x={0} y={-9} fontSize={10} fill="var(--sj-ink-soft)" stroke="none">
          {formatKmShort(l.scaleKm)}
        </text>
      </g>
      <line
        x1={l.from.x}
        y1={l.from.y}
        x2={l.to.x}
        y2={l.to.y}
        stroke="var(--sj-metro)"
        strokeWidth={4}
        strokeDasharray="6 8"
        strokeLinecap="round"
      />
      <circle cx={l.from.x} cy={l.from.y} r={8} fill="#ffc93c" stroke="var(--sj-ink)" strokeWidth={3} />
      <circle cx={l.to.x} cy={l.to.y} r={8} fill="#1e8a4c" stroke="var(--sj-ink)" strokeWidth={3} />
      {label(l.from, fromLabel, l.to)}
      {label(l.to, toLabel, l.from)}
    </svg>
  );
}
