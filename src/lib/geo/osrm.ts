import type { LatLon } from "@/lib/schemas";

/**
 * OSRM client — server-side only (route handlers / server code).
 * FOSSGIS demo server policy: ≤ 1 req/s, no uptime guarantee, coords are lon,lat.
 * Every call has a hard timeout; after a network or server failure the client stays open for a
 * short cool-down so a dead server never slows down a multi-leg plan.
 */

export type OsrmProfile = "driving" | "foot";

export interface OsrmRoute {
  km: number;
  minutes: number;
}

const TIMEOUT_MS = 4000;
const MIN_GAP_MS = 1000;
const MAX_WAIT_MS = 2000;
const COOLDOWN_MS = 60_000;

let nextSlot = 0;
let downUntil = 0;

function baseUrl(): string {
  return (process.env.OSRM_BASE_URL || "https://router.project-osrm.org").replace(/\/+$/, "");
}

export function osrmAvailable(): boolean {
  return Date.now() >= downUntil;
}

/** Test hook. */
export function resetOsrmState(): void {
  nextSlot = 0;
  downUntil = 0;
}

export async function osrmRoute(from: LatLon, to: LatLon, profile: OsrmProfile = "driving"): Promise<OsrmRoute | null> {
  const deadline = Date.now() + MAX_WAIT_MS;
  while (nextSlot > Date.now()) {
    if (!osrmAvailable() || nextSlot > deadline) return null;
    await new Promise((resolve) => setTimeout(resolve, nextSlot - Date.now()));
  }
  const now = Date.now();
  if (!osrmAvailable() || now > deadline) return null;
  nextSlot = now + MIN_GAP_MS;

  const coords = `${from.lon.toFixed(6)},${from.lat.toFixed(6)};${to.lon.toFixed(6)},${to.lat.toFixed(6)}`;
  const url = `${baseUrl()}/route/v1/${profile}/${coords}?overview=false&alternatives=false&steps=false`;
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": process.env.GEOCODER_USER_AGENT || "SmartJourneyHackathon/0.1" },
      cache: "no-store",
    });
    if (res.status >= 500) throw new Error(`OSRM HTTP ${res.status}`);
    if (!res.ok) return null;
    const json = (await res.json()) as { code?: string; routes?: Array<{ distance?: number; duration?: number }> };
    const r = json?.routes?.[0];
    if (json?.code !== "Ok" || typeof r?.distance !== "number" || typeof r.duration !== "number"
      || !Number.isFinite(r.distance) || !Number.isFinite(r.duration) || r.distance <= 0 || r.duration <= 0) {
      return null;
    }
    return { km: r.distance / 1000, minutes: r.duration / 60 };
  } catch (err) {
    if (err instanceof SyntaxError) return null;
    downUntil = Date.now() + COOLDOWN_MS;
    console.warn("[geo] OSRM failed, using fallback:", (err as Error).message?.slice(0, 120));
    return null;
  }
}

export interface OsrmTable {
  /** km[i][j] and minutes[i][j] from point i to point j; null where OSRM found no route. */
  km: Array<Array<number | null>>;
  minutes: Array<Array<number | null>>;
}

/**
 * Distance/duration matrix for up to 100 points in ONE request (OSRM table service).
 * Used offline by the warm-cache CLI, never per user request. Null on any failure.
 */
export async function osrmTable(points: LatLon[], profile: OsrmProfile = "driving", timeoutMs = 20_000): Promise<OsrmTable | null> {
  if (points.length < 2 || points.length > 100) return null;
  const coords = points.map((p) => `${p.lon.toFixed(6)},${p.lat.toFixed(6)}`).join(";");
  try {
    const res = await fetch(`${baseUrl()}/table/v1/${profile}/${coords}?annotations=distance,duration`, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "User-Agent": process.env.GEOCODER_USER_AGENT || "SmartJourneyHackathon/0.1" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { code?: string; distances?: Array<Array<number | null>>; durations?: Array<Array<number | null>> };
    const { distances, durations } = json;
    const square = (m: unknown): m is Array<Array<number | null>> =>
      Array.isArray(m) && m.length === points.length && m.every((row) => Array.isArray(row) && row.length === points.length);
    if (json.code !== "Ok" || !square(distances) || !square(durations)) return null;
    const ok = (v: number | null) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);
    return {
      km: distances.map((row) => row.map((v) => (ok(v) === null ? null : (v as number) / 1000))),
      minutes: durations.map((row) => row.map((v) => (ok(v) === null ? null : (v as number) / 60))),
    };
  } catch (err) {
    console.warn("[geo] OSRM table failed:", (err as Error).message?.slice(0, 120));
    return null;
  }
}
