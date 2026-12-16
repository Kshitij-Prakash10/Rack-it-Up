import { NextResponse } from "next/server";
import { compareDepartures } from "@/features/transport/departures";
import { TransportInputError } from "@/features/transport";
import { demoMode } from "@/lib/ai/providers";
import { rateLimited } from "@/lib/http/ratelimit";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { TransportRequest } from "@/lib/schemas";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Same request as /api/transport; answers with our pick at several times around `departAt`. */
export async function POST(req: Request) {
  const limited = rateLimited(req, "transport-times");
  if (limited) return limited;
  const body = await parseBody(req, TransportRequest);
  if (!body.ok) return body.response;
  try {
    return NextResponse.json(await compareDepartures(body.data, { network: !demoMode() }));
  } catch (err) {
    if (err instanceof TransportInputError) return errorResponse(400, err.code, err.message);
    console.error("[api/transport/times] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "transport_times_failed", "Could not compare departure times right now.");
  }
}
