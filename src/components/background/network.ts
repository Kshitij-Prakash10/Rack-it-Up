/** Pure: the transit map drawn behind every page. Same size in, same map out. */

export interface Pt {
  x: number;
  y: number;
}

export type LineColor = "metro" | "auto" | "leaf" | "bus";

export interface TransitLine {
  color: LineColor;
  points: Pt[];
  stations: Pt[];
}

export interface Network {
  streets: Array<[Pt, Pt]>;
  lines: TransitLine[];
}

export const STREET_GAP = 52;

/** Steady pseudo-random number in [0, 1) for a grid cell. */
function noise(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Metro-map shape: flat, one 45° change of level, flat again. Runs past both edges of the screen. */
function line(color: LineColor, w: number, y0: number, y1: number, turn: number): TransitLine {
  const drop = Math.abs(y1 - y0);
  const points = [{ x: -60, y: y0 }, { x: turn, y: y0 }, { x: turn + drop, y: y1 }, { x: Math.max(w, turn + drop) + 60, y: y1 }];
  const total = lineLength(points);
  const count = Math.max(2, Math.round(total / 230));
  return { color, points, stations: Array.from({ length: count }, (_, i) => pointAt(points, ((i + 0.5) / count) * total)) };
}

export function lineLength(points: Pt[]): number {
  return points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);
}

/** Point a given distance along a line; clamps at the far end. */
export function pointAt(points: Pt[], distance: number): Pt & { angle: number } {
  let left = distance;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len > 0 && (left <= len || i === points.length - 1)) {
      const k = Math.min(1, left / len);
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, angle: Math.atan2(b.y - a.y, b.x - a.x) };
    }
    left -= len;
  }
  return { ...points[0], angle: 0 };
}

export function buildNetwork(w: number, h: number): Network {
  const cols = Math.ceil(w / STREET_GAP) + 1;
  const rows = Math.ceil(h / STREET_GAP) + 1;
  // Crossings sit slightly off the grid, and some blocks are merged, so it reads as a city and not graph paper.
  const at = (c: number, r: number): Pt => ({ x: (c + (noise(c, r) - 0.5) * 0.34) * STREET_GAP, y: (r + (noise(r + 50, c) - 0.5) * 0.34) * STREET_GAP });
  const streets: Array<[Pt, Pt]> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (noise(c + 9, r) > 0.16) streets.push([at(c, r), at(c + 1, r)]);
      if (noise(c, r + 9) > 0.16) streets.push([at(c, r), at(c, r + 1)]);
      if (noise(c + 3, r + 7) > 0.93) streets.push([at(c, r), at(c + 1, r + 1)]);
    }
  }
  return {
    streets,
    lines: [
      line("metro", w, h * 0.2, h * 0.42, w * 0.16),
      line("auto", w, h * 0.86, h * 0.62, w * 0.1),
      line("leaf", w, h * 0.58, h * 0.9, w * 0.52),
      line("bus", w, h * 0.4, h * 0.14, w * 0.6),
    ],
  };
}
