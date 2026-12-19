import { NextResponse } from "next/server";
import { z } from "zod";
import { defaultAlternatives } from "@/features/planner/alternatives";
import { planSavings } from "@/features/planner/savings";
import { rateLimited } from "@/lib/http/ratelimit";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { City, Leg } from "@/lib/schemas";
import { getLandmark } from "@/lib/seed/load";

export const runtime = "nodejs";
export const maxDuration = 15;

const SavingsRequest = z.object({
  city: City,
  partySize: z.number().int().min(1).max(6),
  legs: z.array(Leg).max(60),
});

/** ₹ and CO2 saved against taking a cab for every planned ride. Offline scorer only; no network calls. */
export async function POST(req: Request) {
  const limited = rateLimited(req, "plan-savings");
  if (limited) return limited;
  const body = await parseBody(req, SavingsRequest, 64 * 1024);
  if (!body.ok) return body.response;
  const { city, partySize, legs } = body.data;
  if (legs.some((leg) => !getLandmark(city, leg.fromLandmarkId) || !getLandmark(city, leg.toLandmarkId))) {
    return errorResponse(400, "invalid_request", "Every ride must use places in the selected city.");
  }
  return NextResponse.json(planSavings(legs, { city, partySize }, defaultAlternatives));
}
