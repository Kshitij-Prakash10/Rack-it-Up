import type { LatLon } from "@/lib/schemas";

/**
 * Open-Meteo hourly precipitation probability (CC BY 4.0 — attribution in the
 * footer). Server-side only; 3 s timeout; 1 h in-memory cache per ~10 km cell.
 * Any failure → { precipProbability: null, source: "none" } (rain penalty skipped).
 */

export interface WeatherResult {
  precipProbability: number | null;
  source: "open-meteo" | "none";
}

const TIMEOUT_MS = 3000;
const TTL_MS = 60 * 60 * 1000;
const NONE: WeatherResult = { precipProbability: null, source: "none" };

let failedUntil = 0;
const cache = new Map<string, { at: number; times: string[]; probs: Array<number | null> }>();

/** Current IST date+hour as "YYYY-MM-DDTHH" (Open-Meteo local time format with timezone=Asia/Kolkata). */
function istNowHourKey(now: Date): string {
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 13);
}

/** Pick the first forecast hour at/after now whose clock hour matches departAt. */
export function pickHour(times: string[], probs: Array<number | null>, departAt: string, now = new Date()): number | null {
  const nowKey = istNowHourKey(now);
  const hh = departAt.slice(0, 2);
  for (let i = 0; i < times.length; i++) {
    const t = times[i].slice(0, 13);
    if (t >= nowKey && t.slice(11, 13) === hh) {
      const p = probs[i];
      return typeof p === "number" && Number.isFinite(p) ? p : null;
    }
  }
  return null;
}

export async function precipProbability(at: LatLon, departAt: string): Promise<WeatherResult> {
  const key = `${at.lat.toFixed(1)},${at.lon.toFixed(1)}`;
  let entry = cache.get(key);
  if (!entry || Date.now() - entry.at > TTL_MS) {
    if (Date.now() < failedUntil) return NONE;
    try {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${at.lat.toFixed(4)}&longitude=${at.lon.toFixed(4)}` +
        `&hourly=precipitation_probability&timezone=Asia%2FKolkata&forecast_days=2`;
      const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
      if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
      const json = (await res.json()) as { hourly?: { time?: string[]; precipitation_probability?: Array<number | null> } };
      const times = json.hourly?.time;
      const probs = json.hourly?.precipitation_probability;
      if (!Array.isArray(times) || !Array.isArray(probs) || times.length !== probs.length) throw new Error("Open-Meteo bad response");
      entry = { at: Date.now(), times, probs };
      cache.set(key, entry);
      if (cache.size > 100) cache.delete(cache.keys().next().value as string);
    } catch (err) {
      failedUntil = Date.now() + 5 * 60 * 1000;
      console.warn("[geo] Open-Meteo failed, skipping rain check:", (err as Error).message?.slice(0, 120));
      return NONE;
    }
  }
  const p = pickHour(entry.times, entry.probs, departAt);
  return p === null ? NONE : { precipProbability: p, source: "open-meteo" };
}
