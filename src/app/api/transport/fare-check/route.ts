import { NextResponse } from "next/server";
import { TransportInputError } from "@/features/transport";
import { fareCheck, FareCheckRequest } from "@/features/transport/vehicles";
import { demoMode } from "@/lib/ai/providers";
import { rateLimited } from "@/lib/http/ratelimit";
import { errorResponse, parseBody } from "@/lib/http/respond";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Is the fare a driver quoted in line with our estimate for this trip? */
export async function POST(req: Request) {
  const limited = rateLimited(req, "transport-fare-check");
  if (limited) return limited;
  const body = await parseBody(req, FareCheckRequest);
  if (!body.ok) return body.response;
  try {
    const result = await fareCheck(body.data, { network: !demoMode() });
    return result ? NextResponse.json(result) : errorResponse(400, "vehicle_unavailable", "We have no fare for this vehicle on this trip.");
  } catch (err) {
    if (err instanceof TransportInputError) return errorResponse(400, err.code, err.message);
    console.error("[api/transport/fare-check] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "fare_check_failed", "Could not check this fare right now.");
  }
}
