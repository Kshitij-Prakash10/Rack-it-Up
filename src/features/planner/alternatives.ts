import { haversineKm } from "@/lib/geo/haversine";
import { haversineRoute } from "@/lib/geo/route";
import { getCachedRoute, getLandmark, getTariffs } from "@/lib/seed/load";
import { scoreLeg } from "@/features/transport/scorer";
import type { TransportOption } from "@/lib/schemas";
import type { AlternativesFn, LegAlternative } from "./rebudget";
import { mainMode, optionCost } from "./options";

/**
 * Synchronous, offline option menu for a leg — the same routing inputs
 * compareLeg(..., { network: false }) uses (committed route cache →
 * haversine × detour) fed to the same pure scorer, so rebudget swaps match
 * what /api/transport would show. No HTTP, < 1 ms per leg.
 */
export function toAlternative(o: TransportOption): LegAlternative {
  return {
    optionId: o.id,
    label: o.label,
    mode: mainMode(o),
    costInr: optionCost(o),
    minutes: Math.round(o.minutes),
    co2g: Math.round(o.co2g),
    maxWalkM: Math.round(Math.max(0, ...o.segments.filter((s) => s.mode === "walk").map((s) => s.km * 1000))),
    hasBus: o.modes.includes("bus"),
    excluded: o.excluded,
  };
}

export const defaultAlternatives: AlternativesFn = (leg, { city, partySize }) => {
  const a = getLandmark(city, leg.fromLandmarkId);
  const b = getLandmark(city, leg.toLandmarkId);
  if (!a || !b) return [];
  const cached = getCachedRoute(city, a.id, b.id, "driving");
  const road = cached ? { km: cached.km, minutesFreeFlow: cached.minutes } : haversineRoute(city, a, b, "driving");
  const walkKm = Math.min(road.km, haversineKm(a, b) * getTariffs(city).detourFactor);
  const options = scoreLeg({
    city,
    departAt: leg.departAt,
    preference: "balanced",
    safety: "high",
    partySize,
    from: { lat: a.lat, lon: a.lon, landmark: a },
    to: { lat: b.lat, lon: b.lon, landmark: b },
    road: { km: road.km, minutesFreeFlow: road.minutesFreeFlow },
    walkKm,
    precipProbability: null,
  });
  return options.map(toAlternative);
};
