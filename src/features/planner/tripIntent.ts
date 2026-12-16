import { CITY_INFO } from "@/lib/seed/cities";
import { UNSUPPORTED_PLACES } from "./coverage";

/**
 * Explicit trip intent read straight from the traveller's words, before any
 * longest-alias guess: "Hyderabad to Varanasi" → from Hyderabad, to Varanasi;
 * "2 days of sightseeing in Surat" → to Surat. Pure: no I/O.
 *
 * A city name only counts as a city phrase when it stands on its own; "Mysore
 * Palace", "Bangalore airport" or "Fort Kochi" are local places, not cities.
 */

export interface TripIntent {
  /** The city the traveller comes from, title-cased ("Hyderabad"), or null. */
  originText: string | null;
  /** The city the trip happens in, title-cased ("Varanasi", "Surat"), or null. */
  destinationText: string | null;
}

const ALIASES: string[][] = [...new Set([...Object.values(CITY_INFO).flatMap((c) => c.words), ...UNSUPPORTED_PLACES])]
  .sort((a, b) => b.length - a.length)
  .map((w) => w.split(" "));

const ORIGIN_BEFORE = new Set(["from"]);
const CONNECTORS = new Set(["to", "se"]);
const DEST_BEFORE = new Set(["to", "se", "in", "into", "visit", "visiting", "explore", "exploring", "around", "reach", "reaching", "towards", "of", "tour", "trip"]);
const DEST_AFTER = new Set(["mein", "me", "main", "ghoomna", "ghumna", "ghoomne", "ghumne", "ghumana", "trip", "tour", "sightseeing", "darshan", "visit", "jana", "jaana", "jaenge", "jayenge"]);
/** Words that may sit right before a bare city name without being part of a place's name. */
const NEUTRAL_BEFORE = new Set([
  "plan", "planning", "a", "an", "the", "and", "then", "also", "i", "we", "me", "mujhe", "hume", "humein", "hum", "kal", "aaj",
  "day", "days", "din", "weekend", "night", "nights", "want", "wanna", "need", "please", "pls", "go", "going", "travel", "travelling",
  "traveling", "for", "at", "on", "is", "my", "our", "fly", "flying", "drive", "head", "heading",
]);
/** Words that may follow a city name without being part of a place's name. */
const BOUNDARY_AFTER = new Set([
  ...CONNECTORS, ...DEST_AFTER, "for", "with", "at", "on", "by", "and", "or", "then", "budget", "under", "within", "max", "rs", "inr",
  "is", "hai", "ke", "ki", "ka", "ko", "tak", "city", "trip", "days", "day", "din", "weekend", "tonight", "today", "tomorrow", "kal", "aaj",
  "this", "next", "please", "pls", "solo", "alone", "cheapest", "cheap", "safe", "via", "from", "in", "around", "raat", "subah", "shaam",
]);

type Role = "origin" | "destination" | "neutral";

function title(words: string[]): string {
  return words.join(" ").replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function matchAt(words: string[], i: number): string[] | null {
  return ALIASES.find((alias) => alias.every((w, k) => words[i + k] === w)) ?? null;
}

/** City phrases with the role their neighbouring words give them, in reading order. */
function cityPhrases(text: string): Array<{ words: string[]; role: Role }> {
  const out: Array<{ words: string[]; role: Role }> = [];
  const clauses = text.toLowerCase().replace(/(\d),(\d)/g, "$1$2").split(/[,;:!?()\n]|\.(?!\d)|\s[-–—]\s/);
  for (const clause of clauses) {
    const words = clause.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length; i++) {
      const alias = matchAt(words, i);
      if (!alias) continue;
      const before = words[i - 1];
      const after = words[i + alias.length];
      const freeBefore = before === undefined || ORIGIN_BEFORE.has(before) || DEST_BEFORE.has(before) || NEUTRAL_BEFORE.has(before) || /^\d/.test(before);
      const freeAfter = after === undefined || BOUNDARY_AFTER.has(after) || /^\d/.test(after);
      if (freeBefore && freeAfter) {
        const role: Role = ORIGIN_BEFORE.has(before ?? "") || (after !== undefined && CONNECTORS.has(after))
          ? "origin"
          : DEST_BEFORE.has(before ?? "") || (after !== undefined && DEST_AFTER.has(after)) ? "destination" : "neutral";
        out.push({ words: alias, role });
      }
      i += alias.length - 1;
    }
  }
  return out;
}

export function extractTripIntent(text: string): TripIntent {
  const phrases = cityPhrases(text);
  const origin = phrases.find((p) => p.role === "origin");
  const named = (p: { words: string[] }) => p.words.join(" ");
  const others = phrases.filter((p) => p.role !== "origin" && (!origin || named(p) !== named(origin)));
  const neutral = others.filter((p) => p.role === "neutral");
  const destination = others.find((p) => p.role === "destination") ?? (neutral.length === 1 ? neutral[0] : null);
  return {
    originText: origin && destination ? title(origin.words) : null,
    destinationText: destination ? title(destination.words) : null,
  };
}

/** The traveller explicitly asked for sightseeing (not inferred from a landmark's name). */
export function asksForSightseeing(text: string): boolean {
  return /\b(sight[- ]?seeing|sightsee|sights|ghoomna|ghumna|ghoomne|ghumne|ghumana)\b/i.test(text);
}
