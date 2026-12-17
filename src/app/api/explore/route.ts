import { NextResponse } from "next/server";
import { z } from "zod";
import { atlasStats, getAtlas, getState, Region, searchAtlas } from "@/features/explore";
import { errorResponse } from "@/lib/http/respond";
import { rateLimited } from "@/lib/http/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 10;

const Query = z.object({
  q: z.string().trim().max(60).optional(),
  region: Region.optional(),
  state: z.string().regex(/^[a-z-]{2,40}$/).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

const CACHE = { "Cache-Control": "public, max-age=3600, s-maxage=86400" };

/**
 * Explore India atlas (no LLM, no external calls).
 * GET /api/explore                → stats + every state (compact)
 * GET /api/explore?state=kerala   → one state with cities
 * GET /api/explore?q=biryani      → ranked search hits (optionally &region=south&limit=5)
 */
export function GET(req: Request) {
  const limited = rateLimited(req, "explore");
  if (limited) return limited;
  const sp = new URL(req.url).searchParams;
  const parsed = Query.safeParse(Object.fromEntries(sp.entries()));
  if (!parsed.success) {
    return errorResponse(400, "invalid_request", parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  }
  const { q, region, state, limit } = parsed.data;
  const atlas = getAtlas();

  if (state) {
    const s = getState(state);
    if (!s) return errorResponse(404, "unknown_state", `No state or union territory with id "${state}"`);
    return NextResponse.json({ state: s }, { headers: CACHE });
  }
  if (q) {
    return NextResponse.json({ query: q, hits: searchAtlas(atlas.states, q, { region: region ?? null, limit }) }, { headers: CACHE });
  }
  const states = atlas.states
    .filter((s) => !region || s.region === region)
    .map(({ id, code, name, type, region: r, capital, tagline, grid, cities }) => ({
      id, code, name, type, region: r, capital, tagline, grid,
      cities: cities.length,
      liveCities: Array.from(new Set(cities.map((c) => c.live).filter(Boolean))),
    }));
  return NextResponse.json({ stats: atlasStats(), note: atlas.note, states }, { headers: CACHE });
}
