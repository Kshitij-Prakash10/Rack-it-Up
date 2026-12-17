import { City as CityEnum, type City } from "@/lib/schemas";
import { CITY_INFO, cityIn } from "@/lib/seed/cities";
import { getLandmarks } from "@/lib/seed/load";
import { getAtlas } from "./atlas";
import { normalizeQuery } from "./search";

/**
 * Honest coverage: when a trip names an Indian place we can't price rides in
 * ("3 days in Shimla"), say so instead of silently planning Bengaluru.
 * Pure (seed + atlas are static imports).
 */

export interface CoverageHit {
  /** The place as written in the atlas, e.g. "Shimla" or "Kerala". */
  place: string;
  stateId: string;
  stateName: string;
  /** Seeded cities in that state we *can* plan, e.g. Rajasthan → ["jaipur"]. */
  suggestions: City[];
}

export class CityNotCoveredError extends Error {
  readonly code = "city_not_covered";
  constructor(readonly hit: CoverageHit) {
    super(coverageMessage(hit));
    this.name = "CityNotCoveredError";
  }
}

/** Names that are everyday Hindi/English words or too short to trust in free text. */
const AMBIGUOUS = new Set(["puri", "gaya", "mon", "mahe", "surat", "tura", "auli", "daman", "vasco"]);
const SHORT_OK = new Set(["leh", "diu"]);

interface Entry {
  needle: string;
  hit: CoverageHit;
}

let entries: Entry[] | null = null;

function landmarkWords(): Set<string> {
  const words = new Set<string>();
  for (const city of CityEnum.options) {
    for (const l of getLandmarks(city)) {
      words.add(normalizeQuery(l.name));
      for (const a of l.aliases) words.add(normalizeQuery(a));
    }
  }
  return words;
}

function buildEntries(): Entry[] {
  const liveWords = new Set(Object.values(CITY_INFO).flatMap((i) => i.words));
  const seeded = landmarkWords();
  const out: Entry[] = [];
  const add = (raw: string, hit: CoverageHit) => {
    const needle = normalizeQuery(raw);
    if (!needle || AMBIGUOUS.has(needle) || liveWords.has(needle) || seeded.has(needle)) return;
    if (needle.length < 4 && !SHORT_OK.has(needle)) return;
    out.push({ needle, hit });
  };
  for (const s of getAtlas().states) {
    const suggestions = Array.from(new Set(s.cities.map((c) => c.live).filter((c): c is City => c !== null)));
    const base = { stateId: s.id, stateName: s.name, suggestions };
    add(s.name, { ...base, place: s.name });
    for (const c of s.cities) {
      if (c.live) continue;
      for (const n of [c.name, ...c.aliases]) add(n.replace(/\s*\(.*\)$/, ""), { ...base, place: c.name });
    }
  }
  // Longest first so "bodh gaya" beats a shorter overlap and "himachal pradesh" beats "himachal".
  return out.sort((a, b) => b.needle.length - a.needle.length);
}

function findIn(text: string): CoverageHit | null {
  entries ??= buildEntries();
  const t = ` ${normalizeQuery(text)} `;
  for (const e of entries) if (t.includes(` ${e.needle} `)) return e.hit;
  return null;
}

/** A trip request that names an uncovered place and no city we serve. */
export function uncoveredPlace(text: string | null | undefined): CoverageHit | null {
  if (!text?.trim() || cityIn(text)) return null;
  return findIn(text);
}

/** The parsed destination is an uncovered place ("Bangalore to Ooty" → Ooty). */
export function uncoveredDestination(destinationText: string | null | undefined): CoverageHit | null {
  return uncoveredPlace(destinationText);
}

export function coverageMessage(hit: CoverageHit): string {
  const where = hit.place === hit.stateName ? hit.place : `${hit.place} (${hit.stateName})`;
  const covered = CityEnum.options.map((c) => CITY_INFO[c].label).join(", ");
  const nearby = hit.suggestions.length
    ? ` In ${hit.stateName} we can plan ${hit.suggestions.map((c) => CITY_INFO[c].label).join(" or ")}.`
    : "";
  return `${where} isn't covered for ride pricing yet, so we won't guess fares there.${nearby} Cities we can plan and compare rides in: ${covered}.`;
}
