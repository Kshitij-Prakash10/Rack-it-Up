import type { City, LatLon } from "@/lib/schemas";
import { getCachedRoute, getTariffs } from "@/lib/seed/load";
import { haversineKm } from "./haversine";
import { osrmRoute, type OsrmProfile } from "./osrm";

export type RouteSource = "osrm" | "cache" | "haversine";

export interface RouteResult {
  km: number;
  /** car free-flow minutes for "driving", walking minutes for "foot" */
  minutesFreeFlow: number;
  source: RouteSource;
}

export interface RouteQuery {
  city: City;
  from: LatLon;
  to: LatLon;
  fromId?: string | null;
  toId?: string | null;
  profile?: OsrmProfile;
  /** true permits live OSRM and its process-local memo. Defaults to offline. */
  network?: boolean;
}

const memo = new Map<string, { km: number; minutes: number }>();
const MEMO_MAX = 500;

function memoKey(q: RouteQuery, profile: OsrmProfile) {
  const r = (n: number) => n.toFixed(4);
  return `${q.city}:${profile}:${r(q.from.lat)},${r(q.from.lon)};${r(q.to.lat)},${r(q.to.lon)}`;
}

/** Free-flow car speed (km/h) used without OSRM: city streets → highway as trips get longer. */
export function freeFlowCarKmh(city: City, km: number): number {
  const { baseKmh, perKmKmh, maxKmh } = getTariffs(city).speeds.carFreeFlow;
  return Math.min(maxKmh, baseKmh + perKmKmh * km);
}

/** Haversine × detour estimate. Pure apart from reading the seed. */
export function haversineRoute(city: City, from: LatLon, to: LatLon, profile: OsrmProfile = "driving"): RouteResult {
  const t = getTariffs(city);
  const km = haversineKm(from, to) * t.detourFactor;
  const kmh = profile === "foot" ? t.speeds.walkKmh : freeFlowCarKmh(city, km);
  return { km, minutesFreeFlow: km > 0 ? (km / kmh) * 60 : 0, source: "haversine" };
}

function finish(city: City, profile: OsrmProfile, km: number, minutes: number, source: RouteSource): RouteResult {
  // The public OSRM demo only routes cars; walking time is always distance / walk speed.
  const mins = profile === "foot" ? (km / getTariffs(city).speeds.walkKmh) * 60 : minutes;
  return { km, minutesFreeFlow: mins, source };
}

function committedRoute(q: RouteQuery, profile: OsrmProfile): RouteResult | undefined {
  if (haversineKm(q.from, q.to) < 0.05) return { km: 0, minutesFreeFlow: 0, source: "haversine" };

  if (q.fromId && q.toId) {
    const hit = getCachedRoute(q.city, q.fromId, q.toId, profile);
    if (hit) return finish(q.city, profile, hit.km, hit.minutes, "cache");
  }
}

/** Deterministic route distance and time from the committed cache or the haversine estimate. */
export function offlineRoute(q: RouteQuery): RouteResult {
  const profile = q.profile ?? "driving";
  return committedRoute(q, profile) ?? haversineRoute(q.city, q.from, q.to, profile);
}

/** Route distance and time, optionally using OSRM after checking the committed cache. */
export async function getRoute(q: RouteQuery): Promise<RouteResult> {
  if (!q.network) return offlineRoute(q);

  const profile = q.profile ?? "driving";
  const committed = committedRoute(q, profile);
  if (committed) return committed;

  const key = memoKey(q, profile);
  const mem = memo.get(key);
  if (mem) return finish(q.city, profile, mem.km, mem.minutes, "cache");

  const live = await osrmRoute(q.from, q.to, profile);
  if (live) {
    if (memo.size >= MEMO_MAX) memo.delete(memo.keys().next().value as string);
    memo.set(key, live);
    return finish(q.city, profile, live.km, live.minutes, "osrm");
  }
  return haversineRoute(q.city, q.from, q.to, profile);
}
