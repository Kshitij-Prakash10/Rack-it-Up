import type { LatLon } from "@/lib/schemas";

/**
 * OSRM client — server-side only (route handlers / server code).
 * FOSSGIS demo server policy: ≤ 1 req/s, no uptime guarantee, coords are lon,lat.
 * Every call has a hard timeout; after a failure the client stays "open" for a
 * short cool-down so a dead server never slows down a multi-leg plan.
 */

export type OsrmProfile = "driving" | "foot";

export interface OsrmRoute {
  km: number;
  minutes: number;
}

const TIMEOUT_MS = 4000;
const MIN_GAP_MS = 1000;
const COOLDOWN_MS = 60_000;

let nextSlot = 0;
let downUntil = 0;

function baseUrl(): string {
  return (process.env.OSRM_BASE_URL || "https://router.project-osrm.org").replace(/\/+$/, "");
}

/** Reserve the next ≥1 s-spaced slot; returns how long to wait. */
function reserveSlot(now: number): number {
  const at = Math.max(now, nextSlot);
  nextSlot = at + MIN_GAP_MS;
  return at - now;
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
  if (!osrmAvailable()) return null;
  const wait = reserveSlot(Date.now());
  // Never queue for long: a caller waiting > 2 s is better served by the fallback.
  if (wait > 2000) return null;
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));

  const coords = `${from.lon.toFixed(6)},${from.lat.toFixed(6)};${to.lon.toFixed(6)},${to.lat.toFixed(6)}`;
  const url = `${baseUrl()}/route/v1/${profile}/${coords}?overview=false&alternatives=false&steps=false`;
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": process.env.GEOCODER_USER_AGENT || "SmartJourneyHackathon/0.1" },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
    const json = (await res.json()) as { code?: string; routes?: Array<{ distance?: number; duration?: number }> };
    const r = json.routes?.[0];
    if (json.code !== "Ok" || !r || typeof r.distance !== "number" || typeof r.duration !== "number" || r.distance <= 0) {
      throw new Error(`OSRM bad response ${json.code ?? "?"}`);
    }
    return { km: r.distance / 1000, minutes: r.duration / 60 };
  } catch (err) {
    downUntil = Date.now() + COOLDOWN_MS;
    console.warn("[geo] OSRM failed, using fallback:", (err as Error).message?.slice(0, 120));
    return null;
  }
}
