import { NextResponse } from "next/server";
import { z } from "zod";
import { removeStop, StopEditError } from "@/features/planner/editStop";
import { rateLimited } from "@/lib/http/ratelimit";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { Constraints, Itinerary } from "@/lib/schemas";
import { getLandmark } from "@/lib/seed/load";

export const runtime = "nodejs";
export const maxDuration = 20;

const EditRequest = z.object({
  itinerary: Itinerary,
  constraints: Constraints,
  removeItemId: z.string().min(1).max(40),
});

/** Remove a stop and re-price the trip in code (offline scorer, no model). */
export async function POST(req: Request) {
  const limited = rateLimited(req, "plan-edit");
  if (limited) return limited;
  const body = await parseBody(req, EditRequest, 256 * 1024);
  if (!body.ok) return body.response;
  const { itinerary, constraints, removeItemId } = body.data;
  if (itinerary.items.length > 60 || itinerary.items.some((i) => i.placeLandmarkId !== null && !getLandmark(itinerary.city, i.placeLandmarkId))) {
    return errorResponse(400, "invalid_request", "Every stop must be a place in the plan's city.");
  }
  try {
    return NextResponse.json(await removeStop(itinerary, constraints, removeItemId));
  } catch (err) {
    if (err instanceof StopEditError) return errorResponse(400, "invalid_edit", err.message);
    console.error("[api/plan/edit] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "edit_failed", "Could not update the plan right now.");
  }
}
