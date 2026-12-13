import type { MatchRequest, Profile } from "@/lib/schemas";
import { minutesApart } from "./time";

export const NEARBY_KM = 2;
const ADULT_BANDS: ReadonlySet<string> = new Set(["18-21", "22-25", "26-30", "31+"]);

export interface Point {
  lat: number;
  lon: number;
}
/** Resolves a landmark ID to coordinates; undefined if unknown. */
export type Locate = (landmarkId: string) => Point | undefined;

export function haversineKm(a: Point, b: Point): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function near(a: string, b: string, locate: Locate | undefined): boolean {
  if (a === b) return true;
  if (!locate) return false;
  const pa = locate(a);
  const pb = locate(b);
  return Boolean(pa && pb && haversineKm(pa, pb) <= NEARBY_KM);
}

export type FilterInput = Pick<MatchRequest, "city" | "fromLandmarkId" | "toLandmarkId" | "departAt" | "windowMinutes" | "user">;

/** Hard filters (ARCHITECTURE §5.1). Pure: no I/O; landmark lookup is injected. */
export function passesHardFilters(req: FilterInput, p: Profile, locate?: Locate): boolean {
  if (p.city !== req.city) return false;
  if (!p.discoverable) return false;
  if (!ADULT_BANDS.has(p.ageBand) || !ADULT_BANDS.has(req.user.ageBand)) return false;
  if (req.user.sameGenderOnly && p.gender !== req.user.gender) return false;
  if (p.sameGenderOnly && p.gender !== req.user.gender) return false;
  if (minutesApart(req.departAt, p.departAt) > req.windowMinutes) return false;
  return near(req.fromLandmarkId, p.fromLandmarkId, locate) && near(req.toLandmarkId, p.toLandmarkId, locate);
}

export function filterCandidates(req: FilterInput, profiles: Profile[], locate?: Locate): Profile[] {
  return profiles.filter((p) => passesHardFilters(req, p, locate));
}
