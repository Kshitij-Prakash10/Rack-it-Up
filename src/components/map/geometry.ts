/** Pure geometry for the route schematic: no I/O, no DOM, no Leaflet. */

export interface LatLon {
  lat: number;
  lon: number;
}

export interface XY {
  x: number;
  y: number;
}

const EARTH_RADIUS_KM = 6371;
const KM_PER_DEG_LAT = (Math.PI * EARTH_RADIUS_KM) / 180;
const toRad = (d: number) => (d * Math.PI) / 180;

/** Great-circle ("as the crow flies") distance in km. */
export function haversineKm(a: LatLon, b: LatLon): number {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export interface SchematicLayout {
  from: XY;
  to: XY;
  /** Drawing units per km (same on both axes, north up). */
  unitsPerKm: number;
  /** A round scale-bar length and its drawn width. */
  scaleKm: number;
  scaleUnits: number;
}

const NICE_KM = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];

/** Largest round distance whose bar fits in maxUnits (falls back to the smallest step). */
export function niceScaleKm(unitsPerKm: number, maxUnits: number): number {
  if (!(unitsPerKm > 0) || !(maxUnits > 0)) return NICE_KM[0];
  let best = NICE_KM[0];
  for (const km of NICE_KM) if (km * unitsPerKm <= maxUnits) best = km;
  return best;
}

/**
 * Places two points in a width×height box, north up, with a local equirectangular projection
 * (longitude shrunk by cos(mean latitude)) so the drawn shape and the scale bar stay true.
 * The pair is centred; identical points sit in the middle.
 */
export function layoutSchematic(a: LatLon, b: LatLon, width: number, height: number, padding: number): SchematicLayout {
  const cosLat = Math.cos(toRad((a.lat + b.lat) / 2));
  // Local km offsets of b relative to a (east = +x, north = +y).
  const dx = (b.lon - a.lon) * KM_PER_DEG_LAT * cosLat;
  const dy = (b.lat - a.lat) * KM_PER_DEG_LAT;
  const innerW = Math.max(1, width - 2 * padding);
  const innerH = Math.max(1, height - 2 * padding);
  const sx = Math.abs(dx) > 1e-9 ? innerW / Math.abs(dx) : Infinity;
  const sy = Math.abs(dy) > 1e-9 ? innerH / Math.abs(dy) : Infinity;
  let unitsPerKm = Math.min(sx, sy);
  // Same or nearly the same place: draw as if 1 km fills the box so the scale bar still makes sense.
  if (!Number.isFinite(unitsPerKm)) unitsPerKm = Math.min(innerW, innerH);
  const cx = width / 2;
  const cy = height / 2;
  const hx = (dx * unitsPerKm) / 2;
  const hy = (dy * unitsPerKm) / 2;
  const scaleKm = niceScaleKm(unitsPerKm, width * 0.3);
  return {
    from: { x: cx - hx, y: cy + hy },
    to: { x: cx + hx, y: cy - hy },
    unitsPerKm,
    scaleKm,
    scaleUnits: scaleKm * unitsPerKm,
  };
}

/** One decimal below 10 km ("9.4 km"), whole km above, metres under 1 km. Deterministic, locale-free. */
export function formatKmShort(km: number): string {
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

/** Shortens long names for an SVG label. */
export function truncateLabel(s: string, max = 26): string {
  const t = s.trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
}
