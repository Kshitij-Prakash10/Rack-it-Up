import { parseFixture } from "@/lib/ai/fixtures";
import { demoMode } from "@/lib/ai/providers";
import { NextResponse } from "next/server";
import { parseRequest } from "@/features/planner";
import { coverageMessage, uncoveredDestination, uncoveredPlace, type CoverageHit } from "@/features/explore/coverage";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { rateLimited } from "@/lib/http/ratelimit";
import { ParseRequest } from "@/lib/schemas";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Matches the frozen ParseRequest text limit (and the 500-character input box); longer text is cropped, not refused. */
const PARSE_TEXT_MAX = 500;

const BoundedParseRequest = ParseRequest.extend({
  text: z.string().trim().min(1).transform((text) => text.slice(0, PARSE_TEXT_MAX)),
});

export async function POST(req: Request) {
  const limited = rateLimited(req, "parse");
  if (limited) return limited;
  const body = await parseBody(req, BoundedParseRequest, 64 * 1024);
  if (!body.ok) return body.response;
  const notCovered = (hit: CoverageHit) => errorResponse(422, "city_not_covered", coverageMessage(hit), false, undefined, { ...hit });
  try {
    const fixture = demoMode() ? parseFixture(body.data) : null;
    if (fixture) return NextResponse.json(fixture);
    // A place in the atlas we can't price ("3 days in Gangtok"): say so and suggest a covered city in that state.
    const named = body.data.city ? null : uncoveredPlace(body.data.text);
    if (named) return notCovered(named);
    const parsed = await parseRequest(body.data);
    const dest = uncoveredDestination(parsed.constraints.destinationText);
    if (dest) return notCovered(dest);
    return NextResponse.json(parsed);
  } catch (err) {
    console.error("[api/parse] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "parse_failed", "Could not understand the request.");
  }
}
