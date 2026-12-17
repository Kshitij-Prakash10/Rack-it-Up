import { NextResponse } from "next/server";
import { z } from "zod";
import { rescueTrip } from "@/features/planner/rescue";
import { RescueSettings } from "@/features/planner/rescueContract";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { rateLimited } from "@/lib/http/ratelimit";
import { Constraints, Itinerary } from "@/lib/schemas";
import { getLandmark } from "@/lib/seed/load";

export const runtime = "nodejs";
export const maxDuration = 30;

const RequestBody = z.object({
  itinerary: Itinerary.extend({ days: z.number().int().min(1).max(7), items: Itinerary.shape.items.max(60), legs: Itinerary.shape.legs.max(60) }),
  constraints: Constraints,
  change: RescueSettings,
  keep: z.array(z.string().max(64)).max(30),
});

export async function POST(req: Request) {
  const limited = rateLimited(req, "plan-rescue", 30);
  if (limited) return limited;
  const body = await parseBody(req, RequestBody, 96 * 1024);
  if (!body.ok) return body.response;
  const { itinerary, constraints, change, keep } = body.data;
  const { city, items, legs, days } = itinerary;
  const allIds = [...items.map((i) => i.placeLandmarkId), ...legs.flatMap((leg) => [leg.fromLandmarkId, leg.toLandmarkId])];
  if (city !== constraints.city || days !== constraints.days || new Set(items.map((i) => i.id)).size !== items.length ||
      allIds.some((id) => id !== null && !getLandmark(city, id)) ||
      items.some((i) => i.day > days || (i.estCostInr ?? 0) < 0) ||
      legs.some((l) => l.day < 1 || l.day > days || l.minutes < 0 || l.costInr < 0) ||
      keep.some((id) => !items.some((i) => i.id === id && (i.kind === "visit" || i.kind === "food")))) {
    return errorResponse(400, "invalid_request", "The itinerary and selected stops do not match the trip.");
  }
  try {
    return NextResponse.json(await rescueTrip(itinerary, constraints, change, keep));
  } catch {
    return errorResponse(500, "rescue_failed", "Could not recalculate the trip.");
  }
}
