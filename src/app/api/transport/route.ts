import { demoMode } from "@/lib/ai/providers";
import { NextResponse } from "next/server";
import { TransportRequest } from "@/lib/schemas";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { rateLimited } from "@/lib/http/ratelimit";
import { compareLeg, TransportInputError } from "@/features/transport";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  if (rateLimited(req, "transport")) return errorResponse(429, "rate_limited", "Too many requests — please wait a few minutes and try again.");
  const body = await parseBody(req, TransportRequest);
  if (!body.ok) return body.response;
  try {
    const online = !demoMode();
    const result = await compareLeg(body.data, { network: online, withReason: online });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof TransportInputError) return errorResponse(400, err.code, err.message);
    console.error("[api/transport] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "transport_failed", "Could not compare transport options right now.");
  }
}
