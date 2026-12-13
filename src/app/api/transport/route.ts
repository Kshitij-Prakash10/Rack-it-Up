import { demoMode } from "@/lib/ai/providers";
import { NextResponse } from "next/server";
import { TransportRequest } from "@/lib/schemas";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { rateLimited } from "@/lib/http/ratelimit";
import { compareLeg, TransportInputError } from "@/features/transport";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  const limited = rateLimited(req, "transport");
  if (limited) return limited;
  const body = await parseBody(req, TransportRequest);
  if (!body.ok) return body.response;
  try {
    const online = !demoMode();
    const usePlanRouting = new URL(req.url).searchParams.get("routing") === "plan";
    const result = await compareLeg(body.data, { network: online && !usePlanRouting, withReason: online });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof TransportInputError) return errorResponse(400, err.code, err.message);
    console.error("[api/transport] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "transport_failed", "Could not compare transport options right now.");
  }
}
