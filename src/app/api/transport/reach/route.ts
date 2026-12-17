import { NextResponse } from "next/server";
import { TransportInputError } from "@/features/transport";
import { reachWithin, ReachRequest } from "@/features/transport/reach";
import { rateLimited } from "@/lib/http/ratelimit";
import { errorResponse, parseBody } from "@/lib/http/respond";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Places in the city that fit a fare budget from one starting point. */
export async function POST(req: Request) {
  const limited = rateLimited(req, "transport-reach");
  if (limited) return limited;
  const body = await parseBody(req, ReachRequest);
  if (!body.ok) return body.response;
  try {
    return NextResponse.json(await reachWithin(body.data));
  } catch (err) {
    if (err instanceof TransportInputError) return errorResponse(400, err.code, err.message);
    console.error("[api/transport/reach] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "transport_reach_failed", "Could not find places for this budget right now.");
  }
}
