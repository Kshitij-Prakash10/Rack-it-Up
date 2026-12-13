import { demoMode } from "@/lib/ai/providers";
import { NextResponse } from "next/server";
import { findCompanions, UnknownLandmarkError } from "@/features/matcher";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { rateLimited } from "@/lib/http/ratelimit";
import { MatchRequest } from "@/lib/schemas";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  if (rateLimited(req, "match")) return errorResponse(429, "rate_limited", "Too many requests, try again in a few minutes");
  const body = await parseBody(req, MatchRequest);
  if (!body.ok) return body.response;
  try {
    return NextResponse.json(await findCompanions(body.data, { withWhy: !demoMode() }));
  } catch (err) {
    if (err instanceof UnknownLandmarkError) return errorResponse(400, "unknown_landmark", err.message);
    console.error("[api/match] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "match_failed", "Could not find companions right now");
  }
}
