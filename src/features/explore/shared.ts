import { z } from "zod";
import type { AtlasCity, AtlasState } from "./atlas";

/** Client-safe atlas helpers: no JSON import here, so browser bundles stay small (the page passes the data as props). */

export const REGIONS = ["north", "central", "east", "west", "south", "northeast", "islands"] as const;
export const Region = z.enum(REGIONS);
export type Region = z.infer<typeof Region>;

export const REGION_LABEL: Record<Region, string> = {
  north: "North",
  central: "Central",
  east: "East",
  west: "West",
  south: "South",
  northeast: "North-East",
  islands: "Islands",
};

/** A city with the state it belongs to, for flat lists (search, swipe deck, quiz). */
export interface CityRef extends AtlasCity {
  id: string;
  stateId: string;
  stateName: string;
  stateCode: string;
  region: Region;
}

export function citySlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[()]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function flattenCities(states: AtlasState[]): CityRef[] {
  return states.flatMap((s) =>
    s.cities.map((c) => ({ ...c, id: `${s.id}/${citySlug(c.name)}`, stateId: s.id, stateName: s.name, stateCode: s.code, region: s.region })),
  );
}

/** Summary numbers for headers and /api/health. */
export function atlasStats(states: AtlasState[]) {
  const cities = flattenCities(states);
  return {
    states: states.filter((s) => s.type === "state").length,
    uts: states.filter((s) => s.type === "ut").length,
    cities: cities.length,
    liveCities: new Set(cities.map((c) => c.live).filter(Boolean)).size,
  };
}
