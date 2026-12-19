import type { City, LatLon, TransportRequest, TransportResponse } from "@/lib/schemas";
import { haversineKm } from "@/lib/geo/haversine";
import { getRoute } from "@/lib/geo/route";
import { precipProbability, type WeatherResult } from "@/lib/geo/weather";
import { getLandmark, getLandmarks, getTariffs, type Landmark } from "@/lib/seed/load";
import { buildFacts } from "./facts";
import { llmReason, templateReason } from "./reason";
import { scoreLeg, type Endpoint, type LegContext } from "./scorer";
import { explainLeg, type LegExplain } from "./explain";
import { isNight } from "./time";

export { fareFor } from "./fares";
export type { LegExplain, OptionExplain, SegmentExplain } from "./explain";
export type { SegCalc, ScoreParts, Weights } from "./scorer";
export type { Fare } from "./fares";
export { isNight, timeSlotFor, trafficMultiplier } from "./time";
export { cabCo2g } from "./co2";

/** Bad input (unknown landmark, missing endpoint or out-of-range trip) — route handlers map this to 400. */
export class TransportInputError extends Error {
  code = "invalid_leg";
}

const NEAREST_LANDMARK_KM = 0.5;
const MAX_TRIP_KM = 80;
// Seed landmarks define the service footprint. Include surrounding neighborhoods.
const CITY_BOUNDS_PADDING_DEG = 0.1;

function isOutsideCity(city: City, from: LatLon, to: LatLon): boolean {
  const landmarks = getLandmarks(city);
  if (!landmarks.length) return false;
  const latitudes = landmarks.map((l) => l.lat);
  const longitudes = landmarks.map((l) => l.lon);
  const south = Math.min(...latitudes) - CITY_BOUNDS_PADDING_DEG;
  const north = Math.max(...latitudes) + CITY_BOUNDS_PADDING_DEG;
  const west = Math.min(...longitudes) - CITY_BOUNDS_PADDING_DEG;
  const east = Math.max(...longitudes) + CITY_BOUNDS_PADDING_DEG;
  return [from, to].some(({ lat, lon }) => lat < south || lat > north || lon < west || lon > east);
}

export function resolveEndpoint(req: TransportRequest, which: "from" | "to"): Endpoint {
  const id = which === "from" ? req.fromLandmarkId : req.toLandmarkId;
  const coords: LatLon | null = which === "from" ? req.from : req.to;
  if (id) {
    const l = getLandmark(req.city, id);
    if (!l) throw new TransportInputError(`Unknown ${which} landmark "${id}" for ${req.city}`);
    return { lat: l.lat, lon: l.lon, landmark: l };
  }
  if (coords) {
    let nearest: Landmark | null = null;
    let bestKm = NEAREST_LANDMARK_KM;
    for (const l of getLandmarks(req.city)) {
      const d = haversineKm(coords, l);
      if (d <= bestKm) {
        bestKm = d;
        nearest = l;
      }
    }
    return { lat: coords.lat, lon: coords.lon, landmark: nearest };
  }
  throw new TransportInputError(`Missing ${which}: give ${which}LandmarkId or ${which} coordinates`);
}

const NO_WEATHER: WeatherResult = { precipProbability: null, source: "none" };

/**
 * Full comparison for one leg. network=false → no OSRM/Open-Meteo calls
 * (committed cache or haversine only); withReason=false → template reason, no LLM.
 */
type Resolved =
  | { same: true }
  | { same: false; ctx: LegContext; road: Awaited<ReturnType<typeof getRoute>>; weather: WeatherResult };

/** Validate the leg and gather the scorer's inputs (route, walking distance, weather). */
async function resolveLeg(req: TransportRequest, network: boolean, weatherOverride?: number | null): Promise<Resolved> {
  const from = resolveEndpoint(req, "from");
  const to = resolveEndpoint(req, "to");
  const directKm = haversineKm(from, to);
  if (directKm > MAX_TRIP_KM) {
    throw new TransportInputError(`Trips over ${MAX_TRIP_KM} km are outside the supported comparison range.`);
  }
  if (isOutsideCity(req.city, from, to)) {
    throw new TransportInputError("Both endpoints must be within the selected city's service area.");
  }
  if (directKm === 0) return { same: true };
  const partySize = Math.min(6, Math.max(1, Math.round(req.partySize ?? 1)));

  const [road, weather] = await Promise.all([
    getRoute({ city: req.city, from, to, fromId: from.landmark?.id, toId: to.landmark?.id, profile: "driving", network }),
    weatherOverride !== undefined
      ? Promise.resolve<WeatherResult>({ precipProbability: weatherOverride, source: weatherOverride === null ? "none" : "open-meteo" })
      : network && req.rainCheck ? precipProbability(from, req.departAt) : Promise.resolve(NO_WEATHER),
  ]);
  const walkKm = Math.min(road.km, directKm * getTariffs(req.city).detourFactor);
  return {
    same: false,
    road,
    weather,
    ctx: {
      city: req.city,
      departAt: req.departAt,
      preference: req.preference,
      safety: req.safety,
      partySize,
      from,
      to,
      road: { km: road.km, minutesFreeFlow: road.minutesFreeFlow },
      walkKm,
      precipProbability: weather.precipProbability,
    },
  };
}

/**
 * The "How we calculated this" breakdown for a leg. Pass the rain chance the
 * comparison used so the explanation reproduces the same ranking.
 */
export async function explainTransport(req: TransportRequest, opts: { network?: boolean; precipProbability: number | null }): Promise<LegExplain | null> {
  const r = await resolveLeg(req, opts.network ?? false, opts.precipProbability);
  return r.same ? null : explainLeg(r.ctx);
}

/**
 * Full comparison for one leg. network=false → no OSRM/Open-Meteo calls
 * (committed cache or haversine only); withReason=false → template reason, no LLM.
 */
export async function compareLeg(req: TransportRequest, opts: { network?: boolean; withReason?: boolean } = {}): Promise<TransportResponse> {
  const network = opts.network ?? false;
  const withReason = opts.withReason ?? false;
  const resolved = await resolveLeg(req, network);
  if (resolved.same) {
    return {
      options: [],
      recommendedId: "",
      reason: "The start and destination are the same place.",
      reasonSource: "template",
      facts: [],
      routingSource: "haversine",
      weather: NO_WEATHER,
      estTrafficLabel: "est. traffic",
    };
  }
  const { ctx, road, weather } = resolved;
  const options = scoreLeg(ctx);
  if (road.source === "osrm" || road.source === "cache") {
    for (const o of options) if (o.modes.some((m) => m !== "metro")) o.sources = [...o.sources, "osm-routing"];
  }

  const factsCtx = {
    departAt: req.departAt,
    preference: req.preference,
    night: isNight(req.city, req.departAt),
    precipProbability: weather.precipProbability,
  };
  const facts = buildFacts(options, factsCtx);
  const recommended = options.find((o) => !o.excluded) ?? options[0];

  let reason = templateReason(options, factsCtx);
  let reasonSource: "llm" | "template" = "template";
  if (withReason) {
    const llm = await llmReason(facts);
    if (llm) {
      reason = llm.text;
      reasonSource = "llm";
    }
  }

  return {
    options,
    recommendedId: recommended?.id ?? "",
    reason,
    reasonSource,
    facts,
    routingSource: road.source,
    weather: { precipProbability: weather.precipProbability, source: weather.source },
    estTrafficLabel: "est. traffic",
  };
}
