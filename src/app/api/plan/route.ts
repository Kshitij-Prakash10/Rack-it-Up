import { NextResponse } from "next/server";
import { buildPlan } from "@/features/planner";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { rateLimited } from "@/lib/http/ratelimit";
import { PlanRequest } from "@/lib/schemas";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  if (rateLimited(req, "plan")) return errorResponse(429, "rate_limited", "Too many requests — try again in a few minutes.");
  const body = await parseBody(req, PlanRequest);
  if (!body.ok) return body.response;
  try {
    return NextResponse.json(await buildPlan(body.data.constraints));
  } catch (err) {
    console.error("[api/plan] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "plan_failed", "Could not build a plan.");
  }
}
