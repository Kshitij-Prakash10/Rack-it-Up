import { NextResponse } from "next/server";
import { TransportInputError } from "@/features/transport";
import { cheapestByVehicle } from "@/features/transport/vehicles";
import { demoMode } from "@/lib/ai/providers";
import { rateLimited } from "@/lib/http/ratelimit";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { TransportRequest } from "@/lib/schemas";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Same request as /api/transport; answers with the cheapest ride for each kind of vehicle. */
export async function POST(req: Request) {
  const limited = rateLimited(req, "transport-vehicles");
  if (limited) return limited;
  const body = await parseBody(req, TransportRequest);
  if (!body.ok) return body.response;
  try {
    return NextResponse.json(await cheapestByVehicle(body.data, { network: !demoMode() }));
  } catch (err) {
    if (err instanceof TransportInputError) return errorResponse(400, err.code, err.message);
    console.error("[api/transport/vehicles] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "transport_vehicles_failed", "Could not compare vehicles right now.");
  }
}
