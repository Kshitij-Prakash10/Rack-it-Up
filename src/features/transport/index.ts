import type { LatLon, TransportRequest, TransportResponse } from "@/lib/schemas";
import { haversineKm } from "@/lib/geo/haversine";
import { getRoute } from "@/lib/geo/route";
import { precipProbability, type WeatherResult } from "@/lib/geo/weather";
import { getLandmark, getLandmarks, getTariffs, type Landmark } from "@/lib/seed/load";
import { buildFacts } from "./facts";
import { llmReason, templateReason } from "./reason";
import { scoreLeg, type Endpoint } from "./scorer";
import { isNight } from "./time";

export { fareFor } from "./fares";
export type { Fare } from "./fares";
export { timeSlotFor, trafficMultiplier } from "./time";
export { cabCo2g } from "./co2";

/** Bad input (unknown landmark / missing endpoint) — route handlers map this to 400. */
export class TransportInputError extends Error {
  code = "invalid_leg";
}

const NEAREST_LANDMARK_KM = 0.5;

function resolveEndpoint(req: TransportRequest, which: "from" | "to"): Endpoint {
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
export async function compareLeg(req: TransportRequest, opts: { network?: boolean; withReason?: boolean } = {}): Promise<TransportResponse> {
  const network = opts.network ?? false;
  const withReason = opts.withReason ?? false;
  const from = resolveEndpoint(req, "from");
  const to = resolveEndpoint(req, "to");
  const partySize = Math.min(6, Math.max(1, Math.round(req.partySize ?? 1)));

  const [road, weather] = await Promise.all([
    getRoute({ city: req.city, from, to, fromId: from.landmark?.id, toId: to.landmark?.id, profile: "driving", network }),
    network && req.rainCheck ? precipProbability(from, req.departAt) : Promise.resolve(NO_WEATHER),
  ]);
  const walkKm = Math.min(road.km, haversineKm(from, to) * getTariffs(req.city).detourFactor);

  const options = scoreLeg({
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
  });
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
    recommendedId: recommended?.id ?? "walk",
    reason,
    reasonSource,
    facts,
    routingSource: road.source,
    weather: { precipProbability: weather.precipProbability, source: weather.source },
    estTrafficLabel: "est. traffic",
  };
}
