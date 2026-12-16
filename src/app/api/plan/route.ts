import { NextResponse } from "next/server";
import { buildPlan, PlannerLocationError } from "@/features/planner";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { rateLimited } from "@/lib/http/ratelimit";
import { PlanRequest } from "@/lib/schemas";
import { getPlaces } from "@/lib/seed/load";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 60;

// These planner aliases map onto seed tags, so they remain useful even when
// the literal alias does not occur in a place's interests.
const interestAliases = ["cafes", "heritage", "temple", "temples", "parks", "markets", "street_food", "art", "sightseeing"];
const BoundedPlanRequest = PlanRequest.extend({
  constraints: PlanRequest.shape.constraints.extend({
    interests: z.array(z.string()),
  }).transform((constraints) => {
    const places = getPlaces(constraints.city);
    const knownTags = new Set([...(places.length ? places : getPlaces("bengaluru")).flatMap((place) => place.interests), ...interestAliases]);
    return {
      ...constraints,
      originText: constraints.originText?.trim().slice(0, 300) ?? null,
      destinationText: constraints.destinationText?.trim().slice(0, 300) ?? null,
      interests: constraints.interests
        .map((tag) => tag.trim().slice(0, 32).toLowerCase())
        .filter((tag) => knownTags.has(tag))
        .slice(0, 6),
    };
  }),
});

export async function POST(req: Request) {
  const limited = rateLimited(req, "plan");
  if (limited) return limited;
  const body = await parseBody(req, BoundedPlanRequest, 64 * 1024);
  if (!body.ok) return body.response;
  try {
    return NextResponse.json(await buildPlan(body.data.constraints));
  } catch (err) {
    if (err instanceof PlannerLocationError) return errorResponse(400, "unsupported_location", err.message);
    console.error("[api/plan] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "plan_failed", "Could not build a plan.");
  }
}
