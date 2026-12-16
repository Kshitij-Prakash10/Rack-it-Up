import { getProfiles } from "@/features/matcher/profiles";
import { City } from "@/lib/schemas";
import { cityLabel } from "@/lib/seed/cities";
import { getCachedRoute, getLandmarks, getPlaces, hasTariffs } from "@/lib/seed/load";

/** What the homepage coverage section shows, derived from the seed — never hand-typed. */
export interface Coverage {
  /** Cities with seeded places and landmarks: the planner can build a day plan. */
  plan: City[];
  /** Cities with landmarks, a tariff table and cached road times: Move can rank rides. */
  move: City[];
  /** Cities with seeded (fictional, demo) companion profiles. */
  match: City[];
  landmarks: number;
  places: number;
  cachedRoutes: number;
}

export interface CoverageSource {
  cities: readonly City[];
  landmarkIds: (city: City) => string[];
  places: (city: City) => number;
  tariffs: (city: City) => boolean;
  cached: (city: City, from: string, to: string) => boolean;
  profiles: (city: City) => number;
}

/** Pure: counts what each tool can do per city from the given source. */
export function computeCoverage(src: CoverageSource): Coverage {
  const out: Coverage = { plan: [], move: [], match: [], landmarks: 0, places: 0, cachedRoutes: 0 };
  for (const city of src.cities) {
    const ids = src.landmarkIds(city);
    const places = src.places(city);
    let routes = 0;
    for (const a of ids) for (const b of ids) if (a !== b && src.cached(city, a, b)) routes++;
    out.landmarks += ids.length;
    out.places += places;
    out.cachedRoutes += routes;
    if (ids.length > 0 && places > 0) out.plan.push(city);
    if (ids.length >= 2 && src.tariffs(city) && routes > 0) out.move.push(city);
    if (src.profiles(city) > 0) out.match.push(city);
  }
  return out;
}

/** Road-time pairs: a pair counts once if either the driving or the walking time is cached. */
const seedSource: CoverageSource = {
  cities: City.options,
  landmarkIds: (city) => getLandmarks(city).map((l) => l.id),
  places: (city) => getPlaces(city).length,
  tariffs: hasTariffs,
  cached: (city, a, b) => Boolean(getCachedRoute(city, a, b, "driving") ?? getCachedRoute(city, a, b, "foot")),
  profiles: (city) => getProfiles(city).length,
};

let memo: Coverage | null = null;

/** Coverage of the bundled seed (computed once per server process). */
export function seedCoverage(): Coverage {
  return (memo ??= computeCoverage(seedSource));
}

export function cityNames(cities: readonly City[]): string[] {
  return cities.map(cityLabel);
}
