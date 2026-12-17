import type { City } from "@/lib/schemas";
import type { AtlasState } from "./atlas";
import { citySlug, type Region } from "./shared";
import { destinationRoutes } from "./destinations";

/**
 * Atlas search. Pure and dependency-free so the browser (instant search box) and
 * GET /api/explore share one ranking. Matches names and aliases first, then
 * capitals, then what a place is famous for (so "biryani" finds Telangana).
 */

export interface SearchHit {
  kind: "state" | "city";
  /** "kerala" or "kerala/kochi" */
  id: string;
  stateId: string;
  name: string;
  /** Second line: state name for cities, capital for states, or the matched highlight. */
  sub: string;
  code: string;
  region: Region;
  live: City | null;
  score: number;
}

export function normalizeQuery(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** 100 exact, 85 prefix, 70 word prefix, 50 substring, 0 no match. */
function nameScore(q: string, candidate: string): number {
  const c = normalizeQuery(candidate);
  if (!c) return 0;
  if (c === q) return 100;
  if (c.startsWith(q)) return 85;
  if (c.split(" ").some((w) => w.startsWith(q))) return 70;
  if (q.length >= 3 && c.includes(q)) return 50;
  return 0;
}

function best(q: string, names: string[]): number {
  return names.reduce((m, n) => Math.max(m, nameScore(q, n)), 0);
}

export function searchAtlas(states: AtlasState[], query: string, opts: { region?: Region | null; limit?: number } = {}): SearchHit[] {
  const q = normalizeQuery(query).slice(0, 60);
  const limit = Math.max(1, Math.min(opts.limit ?? 12, 50));
  if (!q) return [];
  const hits: SearchHit[] = [];
  for (const s of states) {
    if (opts.region && s.region !== opts.region) continue;
    const stateName = best(q, [s.name, s.code, s.id.replace(/-/g, " ")]);
    const capital = nameScore(q, s.capital) * 0.7;
    const extras = [...s.famousFor, ...s.foods, ...s.festivals];
    const extraHit = q.length >= 3 ? extras.find((e) => nameScore(q, e) > 0) : undefined;
    const stateScore = Math.max(stateName, capital, extraHit ? 35 : 0);
    if (stateScore > 0) {
      const sub = stateName > 0 ? `${s.type === "ut" ? "Union territory" : "State"} · capital ${s.capital}` : extraHit && stateScore === 35 ? `Known for ${extraHit}` : `Capital ${s.capital}`;
      // States rank just above their own same-named city (Goa, Delhi, Chandigarh).
      hits.push({ kind: "state", id: s.id, stateId: s.id, name: s.name, sub, code: s.code, region: s.region, live: s.cities.find((c) => c.live)?.live ?? null, score: stateScore + 1 });
    }
    for (const c of s.cities) {
      const id = `${s.id}/${citySlug(c.name)}`;
      const route = destinationRoutes[id];
      const aliases = route ? [...c.aliases, route.toName] : c.aliases;
      const score = Math.max(nameScore(q, c.name), best(q, aliases) - 5);
      if (score > 0) {
        hits.push({ kind: "city", id, stateId: s.id, name: c.name, sub: s.name, code: s.code, region: s.region, live: c.live, score });
      }
    }
  }
  return hits.sort((a, b) => b.score - a.score || Number(!!b.live) - Number(!!a.live) || a.name.localeCompare(b.name)).slice(0, limit);
}
