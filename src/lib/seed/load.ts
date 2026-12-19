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
import puneLandmarks from "../../../data/seed/pune/landmarks.json";
import punePlaces from "../../../data/seed/pune/places.json";
import puneTariffs from "../../../data/seed/pune/tariffs.json";
import puneRoutes from "../../../data/cache/osrm/pune.json";
import kochiLandmarks from "../../../data/seed/kochi/landmarks.json";
import kochiPlaces from "../../../data/seed/kochi/places.json";
import kochiTariffs from "../../../data/seed/kochi/tariffs.json";
import kochiRoutes from "../../../data/cache/osrm/kochi.json";
import udaipurLandmarks from "../../../data/seed/udaipur/landmarks.json";
import udaipurPlaces from "../../../data/seed/udaipur/places.json";
import udaipurTariffs from "../../../data/seed/udaipur/tariffs.json";
import udaipurRoutes from "../../../data/cache/osrm/udaipur.json";
import amritsarLandmarks from "../../../data/seed/amritsar/landmarks.json";
import amritsarPlaces from "../../../data/seed/amritsar/places.json";
import amritsarTariffs from "../../../data/seed/amritsar/tariffs.json";
import amritsarRoutes from "../../../data/cache/osrm/amritsar.json";
import rishikeshLandmarks from "../../../data/seed/rishikesh/landmarks.json";
import rishikeshPlaces from "../../../data/seed/rishikesh/places.json";
import rishikeshTariffs from "../../../data/seed/rishikesh/tariffs.json";
import rishikeshRoutes from "../../../data/cache/osrm/rishikesh.json";
import puducherryLandmarks from "../../../data/seed/puducherry/landmarks.json";
import puducherryPlaces from "../../../data/seed/puducherry/places.json";
import puducherryTariffs from "../../../data/seed/puducherry/tariffs.json";
import puducherryRoutes from "../../../data/cache/osrm/puducherry.json";
import ahmedabadLandmarks from "../../../data/seed/ahmedabad/landmarks.json";
import ahmedabadPlaces from "../../../data/seed/ahmedabad/places.json";
import ahmedabadTariffs from "../../../data/seed/ahmedabad/tariffs.json";
import ahmedabadRoutes from "../../../data/cache/osrm/ahmedabad.json";
import lucknowLandmarks from "../../../data/seed/lucknow/landmarks.json";
import lucknowPlaces from "../../../data/seed/lucknow/places.json";
import lucknowTariffs from "../../../data/seed/lucknow/tariffs.json";
import lucknowRoutes from "../../../data/cache/osrm/lucknow.json";
import chandigarhLandmarks from "../../../data/seed/chandigarh/landmarks.json";
import chandigarhPlaces from "../../../data/seed/chandigarh/places.json";
import chandigarhTariffs from "../../../data/seed/chandigarh/tariffs.json";
import chandigarhRoutes from "../../../data/cache/osrm/chandigarh.json";
import ootyLandmarks from "../../../data/seed/ooty/landmarks.json";
import ootyPlaces from "../../../data/seed/ooty/places.json";
import ootyTariffs from "../../../data/seed/ooty/tariffs.json";
import ootyRoutes from "../../../data/cache/osrm/ooty.json";
import shimlaLandmarks from "../../../data/seed/shimla/landmarks.json";
import shimlaPlaces from "../../../data/seed/shimla/places.json";
import shimlaTariffs from "../../../data/seed/shimla/tariffs.json";
import shimlaRoutes from "../../../data/cache/osrm/shimla.json";
import manaliLandmarks from "../../../data/seed/manali/landmarks.json";
import manaliPlaces from "../../../data/seed/manali/places.json";
import manaliTariffs from "../../../data/seed/manali/tariffs.json";
import manaliRoutes from "../../../data/cache/osrm/manali.json";
import darjeelingLandmarks from "../../../data/seed/darjeeling/landmarks.json";
import darjeelingPlaces from "../../../data/seed/darjeeling/places.json";
import darjeelingTariffs from "../../../data/seed/darjeeling/tariffs.json";
import darjeelingRoutes from "../../../data/cache/osrm/darjeeling.json";
import jodhpurLandmarks from "../../../data/seed/jodhpur/landmarks.json";
import jodhpurPlaces from "../../../data/seed/jodhpur/places.json";
import jodhpurTariffs from "../../../data/seed/jodhpur/tariffs.json";
import jodhpurRoutes from "../../../data/cache/osrm/jodhpur.json";
import jaisalmerLandmarks from "../../../data/seed/jaisalmer/landmarks.json";
import jaisalmerPlaces from "../../../data/seed/jaisalmer/places.json";
import jaisalmerTariffs from "../../../data/seed/jaisalmer/tariffs.json";
import jaisalmerRoutes from "../../../data/cache/osrm/jaisalmer.json";
import hampiLandmarks from "../../../data/seed/hampi/landmarks.json";
import hampiPlaces from "../../../data/seed/hampi/places.json";
import hampiTariffs from "../../../data/seed/hampi/tariffs.json";
import hampiRoutes from "../../../data/cache/osrm/hampi.json";
import maduraiLandmarks from "../../../data/seed/madurai/landmarks.json";
import maduraiPlaces from "../../../data/seed/madurai/places.json";
import maduraiTariffs from "../../../data/seed/madurai/tariffs.json";
import maduraiRoutes from "../../../data/cache/osrm/madurai.json";
import thiruvananthapuramLandmarks from "../../../data/seed/thiruvananthapuram/landmarks.json";
import thiruvananthapuramPlaces from "../../../data/seed/thiruvananthapuram/places.json";
import thiruvananthapuramTariffs from "../../../data/seed/thiruvananthapuram/tariffs.json";
import thiruvananthapuramRoutes from "../../../data/cache/osrm/thiruvananthapuram.json";
import bhubaneswarLandmarks from "../../../data/seed/bhubaneswar/landmarks.json";
import bhubaneswarPlaces from "../../../data/seed/bhubaneswar/places.json";
import bhubaneswarTariffs from "../../../data/seed/bhubaneswar/tariffs.json";
import bhubaneswarRoutes from "../../../data/cache/osrm/bhubaneswar.json";
import guwahatiLandmarks from "../../../data/seed/guwahati/landmarks.json";
import guwahatiPlaces from "../../../data/seed/guwahati/places.json";
import guwahatiTariffs from "../../../data/seed/guwahati/tariffs.json";
import guwahatiRoutes from "../../../data/cache/osrm/guwahati.json";
import indoreLandmarks from "../../../data/seed/indore/landmarks.json";
import indorePlaces from "../../../data/seed/indore/places.json";
import indoreTariffs from "../../../data/seed/indore/tariffs.json";
import indoreRoutes from "../../../data/cache/osrm/indore.json";
import visakhapatnamLandmarks from "../../../data/seed/visakhapatnam/landmarks.json";
import visakhapatnamPlaces from "../../../data/seed/visakhapatnam/places.json";
import visakhapatnamTariffs from "../../../data/seed/visakhapatnam/tariffs.json";
import visakhapatnamRoutes from "../../../data/cache/osrm/visakhapatnam.json";
import srinagarLandmarks from "../../../data/seed/srinagar/landmarks.json";
import srinagarPlaces from "../../../data/seed/srinagar/places.json";
import srinagarTariffs from "../../../data/seed/srinagar/tariffs.json";
import srinagarRoutes from "../../../data/cache/osrm/srinagar.json";
import lehLandmarks from "../../../data/seed/leh/landmarks.json";
import lehPlaces from "../../../data/seed/leh/places.json";
import lehTariffs from "../../../data/seed/leh/tariffs.json";
import lehRoutes from "../../../data/cache/osrm/leh.json";
import { CITY_INFO } from "./cities";
import { devanagariToLatin } from "./translit";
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
  pune: { landmarks: puneLandmarks, places: punePlaces, tariffs: puneTariffs, routeCache: puneRoutes },
  kochi: { landmarks: kochiLandmarks, places: kochiPlaces, tariffs: kochiTariffs, routeCache: kochiRoutes },
  udaipur: { landmarks: udaipurLandmarks, places: udaipurPlaces, tariffs: udaipurTariffs, routeCache: udaipurRoutes },
  amritsar: { landmarks: amritsarLandmarks, places: amritsarPlaces, tariffs: amritsarTariffs, routeCache: amritsarRoutes },
  rishikesh: { landmarks: rishikeshLandmarks, places: rishikeshPlaces, tariffs: rishikeshTariffs, routeCache: rishikeshRoutes },
  puducherry: { landmarks: puducherryLandmarks, places: puducherryPlaces, tariffs: puducherryTariffs, routeCache: puducherryRoutes },
  ahmedabad: { landmarks: ahmedabadLandmarks, places: ahmedabadPlaces, tariffs: ahmedabadTariffs, routeCache: ahmedabadRoutes },
  lucknow: { landmarks: lucknowLandmarks, places: lucknowPlaces, tariffs: lucknowTariffs, routeCache: lucknowRoutes },
  chandigarh: { landmarks: chandigarhLandmarks, places: chandigarhPlaces, tariffs: chandigarhTariffs, routeCache: chandigarhRoutes },
  ooty: { landmarks: ootyLandmarks, places: ootyPlaces, tariffs: ootyTariffs, routeCache: ootyRoutes },
  shimla: { landmarks: shimlaLandmarks, places: shimlaPlaces, tariffs: shimlaTariffs, routeCache: shimlaRoutes },
  manali: { landmarks: manaliLandmarks, places: manaliPlaces, tariffs: manaliTariffs, routeCache: manaliRoutes },
  darjeeling: { landmarks: darjeelingLandmarks, places: darjeelingPlaces, tariffs: darjeelingTariffs, routeCache: darjeelingRoutes },
  jodhpur: { landmarks: jodhpurLandmarks, places: jodhpurPlaces, tariffs: jodhpurTariffs, routeCache: jodhpurRoutes },
  jaisalmer: { landmarks: jaisalmerLandmarks, places: jaisalmerPlaces, tariffs: jaisalmerTariffs, routeCache: jaisalmerRoutes },
  hampi: { landmarks: hampiLandmarks, places: hampiPlaces, tariffs: hampiTariffs, routeCache: hampiRoutes },
  madurai: { landmarks: maduraiLandmarks, places: maduraiPlaces, tariffs: maduraiTariffs, routeCache: maduraiRoutes },
  thiruvananthapuram: { landmarks: thiruvananthapuramLandmarks, places: thiruvananthapuramPlaces, tariffs: thiruvananthapuramTariffs, routeCache: thiruvananthapuramRoutes },
  bhubaneswar: { landmarks: bhubaneswarLandmarks, places: bhubaneswarPlaces, tariffs: bhubaneswarTariffs, routeCache: bhubaneswarRoutes },
  guwahati: { landmarks: guwahatiLandmarks, places: guwahatiPlaces, tariffs: guwahatiTariffs, routeCache: guwahatiRoutes },
  indore: { landmarks: indoreLandmarks, places: indorePlaces, tariffs: indoreTariffs, routeCache: indoreRoutes },
  visakhapatnam: { landmarks: visakhapatnamLandmarks, places: visakhapatnamPlaces, tariffs: visakhapatnamTariffs, routeCache: visakhapatnamRoutes },
  srinagar: { landmarks: srinagarLandmarks, places: srinagarPlaces, tariffs: srinagarTariffs, routeCache: srinagarRoutes },
  leh: { landmarks: lehLandmarks, places: lehPlaces, tariffs: lehTariffs, routeCache: lehRoutes },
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
  return devanagariToLatin(text)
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
  return matchLandmark(city, text)?.landmark ?? null;
}

/** How free text matched a landmark: 3 = its id, name or alias; 2 = a name or alias inside the text; 1 = a near spelling. */
export interface LandmarkMatch {
  landmark: Landmark;
  strength: 1 | 2 | 3;
}

/** `resolveLandmark`, plus how strong the match was (so callers can rank cities). */
export function matchLandmark(city: City, text: string): LandmarkMatch | null {
  const landmarks = getLandmarks(city);
  const norm = normalizeText(text);
  if (!norm || landmarks.length === 0) return null;

  const byId = getLandmark(city, norm.replace(/ /g, "_"));
  if (byId) return { landmark: byId, strength: 3 };

  const candidates = landmarks.map((l) => ({ l, phrases: [...new Set([normalizeText(l.name), ...l.aliases.map(normalizeText)])] }));

  // 1. exact phrase
  for (const { l, phrases } of candidates) if (phrases.includes(norm)) return { landmark: l, strength: 3 };

  // Generic aliases work on their own, but "Yelahanka railway station" is not KSR.
  // Only this city's own name is filler: "Mysuru airport" must not become "airport" in Bengaluru.
  const ownName = new Set(CITY_INFO[city].words.filter((w) => !w.includes(" ")));
  const cleaned = norm.split(" ").filter((w) => !STOPWORDS.has(w) && !ownName.has(w)).join(" ");
  for (const { l, phrases } of candidates) if (phrases.includes(cleaned)) return { landmark: l, strength: 3 };

  // 2. longest specific alias appearing as whole words inside the text
  let best: { l: Landmark; len: number } | null = null;
  for (const { l, phrases } of candidates) {
    for (const p of phrases) {
      if (p.length >= 3 && !GENERIC_LANDMARKS.has(p) && containsPhrase(norm, p) && (!best || p.length > best.len)) best = { l, len: p.length };
    }
  }
  if (best) return { landmark: best.l, strength: 2 };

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
  return tied || !fuzzy ? null : { landmark: fuzzy.l, strength: 1 };
}
