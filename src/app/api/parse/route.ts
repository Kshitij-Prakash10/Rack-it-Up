import { parseFixture } from "@/lib/ai/fixtures";
import { demoMode } from "@/lib/ai/providers";
import { NextResponse } from "next/server";
import { parseRequest } from "@/features/planner";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { rateLimited } from "@/lib/http/ratelimit";
import { ParseRequest } from "@/lib/schemas";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  if (rateLimited(req, "parse")) return errorResponse(429, "rate_limited", "Too many requests — try again in a few minutes.");
  const body = await parseBody(req, ParseRequest);
  if (!body.ok) return body.response;
  try {
    const fixture = demoMode() ? parseFixture(body.data) : null;
    return NextResponse.json(fixture ?? await parseRequest(body.data));
  } catch (err) {
    console.error("[api/parse] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "parse_failed", "Could not understand the request.");
  }
}
