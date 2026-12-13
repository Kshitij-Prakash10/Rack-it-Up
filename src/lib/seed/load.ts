import type { City } from "@/lib/schemas";
import blrLandmarksJson from "../../../data/seed/bengaluru/landmarks.json";
import blrPlacesJson from "../../../data/seed/bengaluru/places.json";
import blrTariffsJson from "../../../data/seed/bengaluru/tariffs.json";
import blrRouteCacheJson from "../../../data/cache/osrm/bengaluru.json";
import delhiLandmarks from "../../../data/seed/delhi/landmarks.json";
import delhiPlaces from "../../../data/seed/delhi/places.json";
import delhiTariffs from "../../../data/seed/delhi/tariffs.json";
import delhiRoutes from "../../../data/cache/osrm/delhi.json";
import mumbaiLandmarks from "../../../data/seed/mumbai/landmarks.json";
import mumbaiPlaces from "../../../data/seed/mumbai/places.json";
import mumbaiTariffs from "../../../data/seed/mumbai/tariffs.json";
import mumbaiRoutes from "../../../data/cache/osrm/mumbai.json";
import hyderabadLandmarks from "../../../data/seed/hyderabad/landmarks.json";
import hyderabadPlaces from "../../../data/seed/hyderabad/places.json";
import hyderabadTariffs from "../../../data/seed/hyderabad/tariffs.json";
import hyderabadRoutes from "../../../data/cache/osrm/hyderabad.json";
import chennaiLandmarks from "../../../data/seed/chennai/landmarks.json";
import chennaiPlaces from "../../../data/seed/chennai/places.json";
import chennaiTariffs from "../../../data/seed/chennai/tariffs.json";
import chennaiRoutes from "../../../data/cache/osrm/chennai.json";
import kolkataLandmarks from "../../../data/seed/kolkata/landmarks.json";
import kolkataPlaces from "../../../data/seed/kolkata/places.json";
import kolkataTariffs from "../../../data/seed/kolkata/tariffs.json";
import kolkataRoutes from "../../../data/cache/osrm/kolkata.json";
import jaipurLandmarks from "../../../data/seed/jaipur/landmarks.json";
import jaipurPlaces from "../../../data/seed/jaipur/places.json";
import jaipurTariffs from "../../../data/seed/jaipur/tariffs.json";
import jaipurRoutes from "../../../data/cache/osrm/jaipur.json";
import agraLandmarks from "../../../data/seed/agra/landmarks.json";
import agraPlaces from "../../../data/seed/agra/places.json";
import agraTariffs from "../../../data/seed/agra/tariffs.json";
import agraRoutes from "../../../data/cache/osrm/agra.json";
import varanasiLandmarks from "../../../data/seed/varanasi/landmarks.json";
import varanasiPlaces from "../../../data/seed/varanasi/places.json";
import varanasiTariffs from "../../../data/seed/varanasi/tariffs.json";
import varanasiRoutes from "../../../data/cache/osrm/varanasi.json";
import goaLandmarks from "../../../data/seed/goa/landmarks.json";
import goaPlaces from "../../../data/seed/goa/places.json";
import goaTariffs from "../../../data/seed/goa/tariffs.json";
import goaRoutes from "../../../data/cache/osrm/goa.json";
import mysuruLandmarks from "../../../data/seed/mysuru/landmarks.json";
import mysuruPlaces from "../../../data/seed/mysuru/places.json";
import mysuruTariffs from "../../../data/seed/mysuru/tariffs.json";
import mysuruRoutes from "../../../data/cache/osrm/mysuru.json";
import { CITY_INFO } from "./cities";
import { Landmark, Place, RouteCache, Tariffs } from "./schemas";

export type { Landmark, LandmarkKind, Place, Tariffs, RouteCache } from "./schemas";

/**
 * Seed loader (owner C). Seed JSON is imported statically so the bundler
 * ships it — never read seed files with fs at runtime. Everything is
 * Zod-validated once, lazily; a bad seed edit throws loudly (and fails the
 * seed test) instead of silently corrupting numbers.
 */

interface CitySeed {
  landmarks: Landmark[];
  byId: Map<string, Landmark>;
  places: Place[];
  tariffs: Tariffs;
  routeCache: RouteCache;
}

const RAW: Partial<Record<City, { landmarks: unknown; places: unknown; tariffs: unknown; routeCache: unknown }>> = {
  bengaluru: { landmarks: blrLandmarksJson, places: blrPlacesJson, tariffs: blrTariffsJson, routeCache: blrRouteCacheJson },
  delhi: { landmarks: delhiLandmarks, places: delhiPlaces, tariffs: delhiTariffs, routeCache: delhiRoutes },
  mumbai: { landmarks: mumbaiLandmarks, places: mumbaiPlaces, tariffs: mumbaiTariffs, routeCache: mumbaiRoutes },
  hyderabad: { landmarks: hyderabadLandmarks, places: hyderabadPlaces, tariffs: hyderabadTariffs, routeCache: hyderabadRoutes },
  chennai: { landmarks: chennaiLandmarks, places: chennaiPlaces, tariffs: chennaiTariffs, routeCache: chennaiRoutes },
  kolkata: { landmarks: kolkataLandmarks, places: kolkataPlaces, tariffs: kolkataTariffs, routeCache: kolkataRoutes },
  jaipur: { landmarks: jaipurLandmarks, places: jaipurPlaces, tariffs: jaipurTariffs, routeCache: jaipurRoutes },
  agra: { landmarks: agraLandmarks, places: agraPlaces, tariffs: agraTariffs, routeCache: agraRoutes },
  varanasi: { landmarks: varanasiLandmarks, places: varanasiPlaces, tariffs: varanasiTariffs, routeCache: varanasiRoutes },
  goa: { landmarks: goaLandmarks, places: goaPlaces, tariffs: goaTariffs, routeCache: goaRoutes },
  mysuru: { landmarks: mysuruLandmarks, places: mysuruPlaces, tariffs: mysuruTariffs, routeCache: mysuruRoutes },
};

const loaded = new Map<City, CitySeed>();

function seed(city: City): CitySeed | undefined {
  const hit = loaded.get(city);
  if (hit) return hit;
  const raw = RAW[city];
  if (!raw) return undefined;
  const landmarks = Landmark.array().parse(raw.landmarks);
  const s: CitySeed = {
    landmarks,
    byId: new Map(landmarks.map((l) => [l.id, l])),
    places: Place.array().parse(raw.places),
    tariffs: Tariffs.parse(raw.tariffs),
    routeCache: RouteCache.parse(raw.routeCache),
  };
  loaded.set(city, s);
  return s;
}

export function getLandmarks(city: City): Landmark[] {
  return seed(city)?.landmarks ?? [];
}

export function getLandmark(city: City, id: string): Landmark | undefined {
  return seed(city)?.byId.get(id);
}

export function getPlaces(city: City): Place[] {
  return seed(city)?.places ?? [];
}

/** Cities with seeded tariffs. */
export function hasTariffs(city: City): boolean {
  return Boolean(RAW[city]);
}

/**
 * Tariffs for a city. A city without its own seed falls back
 * to Bengaluru's table — callers must then mark every fare as estimated
 * (see `hasTariffs`).
 */
export function getTariffs(city: City): Tariffs {
  return (seed(city) ?? seed("bengaluru")!).tariffs;
}

/** Committed OSRM cache entry for a landmark pair, if warmed. */
export function getCachedRoute(city: City, fromId: string, toId: string, profile: "driving" | "foot"): { km: number; minutes: number } | undefined {
  const routes = seed(city)?.routeCache.routes;
  if (!routes) return undefined;
  return routes[`${fromId}__${toId}__${profile}`];
}

// ---------- landmark resolution (code-only, no LLM) ----------

/** Words that carry no place information (English + Hinglish fillers). */
const STOPWORDS = new Set([
  "the", "a", "an", "to", "from", "at", "in", "near", "nearby", "my", "our", "go", "going", "reach", "via",
  "se", "tak", "ko", "ke", "ka", "ki", "jana", "jaana", "hai", "hain", "pe", "par", "paas", "wala", "wali", "mein", "me",
  "area", "hostel", "hotel", "pg",
]);
const GENERIC_LANDMARKS = new Set(["airport", "station", "railway station", "bus stand", "airport terminal", "palace", "food street", "zoo", "safari"]);

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

function similarity(a: string, b: string): number {
  const max = Math.max(a.length, b.length);
  return max === 0 ? 1 : 1 - levenshtein(a, b) / max;
}

function containsPhrase(haystack: string, phrase: string): boolean {
  return ` ${haystack} `.includes(` ${phrase} `);
}

/**
 * Resolve free text ("airport", "Indiranagar hostel", "indranagar") to a
 * seeded landmark: exact id/name/alias → longest alias contained in the text →
 * fuzzy (Levenshtein) match on aliases and names. Returns null when unsure.
 */
export function resolveLandmark(city: City, text: string): Landmark | null {
  const landmarks = getLandmarks(city);
  const norm = normalizeText(text);
  if (!norm || landmarks.length === 0) return null;

  const byId = getLandmark(city, norm.replace(/ /g, "_"));
  if (byId) return byId;

  const candidates = landmarks.map((l) => ({ l, phrases: [...new Set([normalizeText(l.name), ...l.aliases.map(normalizeText)])] }));

  // 1. exact phrase
  for (const { l, phrases } of candidates) if (phrases.includes(norm)) return l;

  // Generic aliases work on their own, but "Yelahanka railway station" is not KSR.
  // Only this city's own name is filler: "Mysuru airport" must not become "airport" in Bengaluru.
  const ownName = new Set(CITY_INFO[city].words.filter((w) => !w.includes(" ")));
  const cleaned = norm.split(" ").filter((w) => !STOPWORDS.has(w) && !ownName.has(w)).join(" ");
  for (const { l, phrases } of candidates) if (phrases.includes(cleaned)) return l;

  // 2. longest specific alias appearing as whole words inside the text
  let best: { l: Landmark; len: number } | null = null;
  for (const { l, phrases } of candidates) {
    for (const p of phrases) {
      if (p.length >= 3 && !GENERIC_LANDMARKS.has(p) && containsPhrase(norm, p) && (!best || p.length > best.len)) best = { l, len: p.length };
    }
  }
  if (best) return best.l;

  // 3. Only compare full phrases. A fragment can be a different neighbourhood.
  if (cleaned.length < 4) return null;
  let fuzzy: { l: Landmark; score: number } | null = null;
  let tied = false;
  for (const { l, phrases } of candidates) {
    for (const p of phrases) {
      if (p.length < 4 || GENERIC_LANDMARKS.has(p)) continue;
      const score = similarity(cleaned, p);
      if (score < 0.8) continue;
      if (!fuzzy || score > fuzzy.score) {
        fuzzy = { l, score };
        tied = false;
      } else if (score === fuzzy.score && fuzzy.l.id !== l.id) {
        tied = true;
      }
    }
  }
  return tied ? null : fuzzy?.l ?? null;
}
