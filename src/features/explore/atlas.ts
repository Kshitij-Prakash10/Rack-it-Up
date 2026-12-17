import { z } from "zod";
import { City } from "@/lib/schemas";
import atlasJson from "../../../data/india/atlas.json";
import { atlasStats as statsOf, flattenCities, Region, type CityRef } from "./shared";

export { REGIONS, REGION_LABEL, Region, citySlug, flattenCities } from "./shared";
export type { CityRef } from "./shared";

/**
 * Explore India atlas (all 28 states + 8 union territories). Travel inspiration only:
 * no fares or durations come from here. Bundled statically and Zod-validated once.
 * Pure: no I/O beyond the static import.
 */

const Lower = z.string().min(1).refine((s) => s === s.toLowerCase(), "aliases must be lowercase");

export const AtlasCity = z.object({
  name: z.string().min(2),
  aliases: z.array(Lower),
  lat: z.number().min(6).max(37.5),
  lon: z.number().min(68).max(98),
  blurb: z.string().min(8).max(90),
  /** The seeded SmartJourney city whose rides we can price, or null. */
  live: City.nullable(),
});

export const AtlasState = z.object({
  id: z.string().regex(/^[a-z-]+$/),
  code: z.string().regex(/^[A-Z]{2}$/),
  name: z.string().min(3),
  type: z.enum(["state", "ut"]),
  region: Region,
  capital: z.string().min(3),
  languages: z.array(z.string()).min(1),
  tagline: z.string().min(10).max(90),
  bestTime: z.string().min(3),
  famousFor: z.array(z.string()).min(2).max(6),
  foods: z.array(z.string()).min(2).max(6),
  festivals: z.array(z.string()).min(1).max(4),
  funFact: z.string().min(10),
  tip: z.string().nullable(),
  grid: z.object({ row: z.number().int().min(0).max(6), col: z.number().int().min(0).max(8) }),
  cities: z.array(AtlasCity).min(1).max(16),
});

export const Atlas = z.object({
  version: z.literal(1),
  accessed: z.string(),
  note: z.string(),
  states: z.array(AtlasState).length(36),
});

export type AtlasCity = z.infer<typeof AtlasCity>;
export type AtlasState = z.infer<typeof AtlasState>;
export type Atlas = z.infer<typeof Atlas>;

let cached: Atlas | null = null;

export function getAtlas(): Atlas {
  cached ??= Atlas.parse(atlasJson);
  return cached;
}

export function getState(id: string): AtlasState | undefined {
  return getAtlas().states.find((s) => s.id === id);
}

export function allCities(): CityRef[] {
  return flattenCities(getAtlas().states);
}

/** Summary numbers for headers and /api/health. */
export function atlasStats(states: AtlasState[] = getAtlas().states) {
  return statsOf(states);
}
