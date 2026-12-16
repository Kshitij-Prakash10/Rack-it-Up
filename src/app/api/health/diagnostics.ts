import "server-only";
import { demoMode, providerChain } from "@/lib/ai/providers";
import { fallbackParse } from "@/features/planner/fallback";
import { templateItems } from "@/features/planner/template";
import { City } from "@/lib/schemas";
import { getLandmark, getLandmarks, getPlaces, getTariffs, hasTariffs } from "@/lib/seed/load";

/**
 * Cheap deployment diagnostics for /api/health. No LLM, no network: it only
 * reads env flags and the bundled seed. Never return env var names or values.
 */

export type HealthMode = "ai" | "fallback" | "demo";

/** Which path the planner takes: demo fixtures, an AI provider, or the rule-based fallback. */
export function healthMode(): HealthMode {
  if (demoMode()) return "demo";
  return providerChain().length > 0 ? "ai" : "fallback";
}

/** Provider family of the primary AI path ("groq"), only in "ai" mode. No model id, no fallback chain. */
export function primaryProvider(mode: HealthMode): string | null {
  if (mode !== "ai") return null;
  return providerChain()[0]?.name.split(":")[0] ?? null;
}

/** True when the city's seed loads, validates and the template planner can build a day from it. */
function cityReady(city: City): boolean {
  if (!hasTariffs(city)) return false;
  getTariffs(city);
  const places = getPlaces(city);
  if (getLandmarks(city).length === 0 || places.length === 0) return false;
  const constraints = fallbackParse(`Explore ${city} for 1 day`, city);
  const items = templateItems({ ...constraints, city }, { places, landmark: (id) => getLandmark(city, id) });
  return items.length > 0;
}

export interface Readiness {
  ok: boolean;
  cities: number;
}

/** Validate every supported city's seed and run the fallback planner once per city. */
export function readiness(): Readiness {
  let cities = 0;
  for (const city of City.options) {
    let ready = false;
    try {
      ready = cityReady(city);
    } catch {
      ready = false;
    }
    if (ready) cities++;
    else console.error(`[health] seed or fallback planner not ready for city ${city}`);
  }
  return { ok: cities === City.options.length, cities };
}
