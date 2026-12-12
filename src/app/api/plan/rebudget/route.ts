import { NextResponse } from "next/server";
import { rebudget } from "@/features/planner";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { RebudgetRequest } from "@/lib/schemas";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  const body = await parseBody(req, RebudgetRequest);
  if (!body.ok) return body.response;
  try {
    return NextResponse.json(rebudget(body.data));
  } catch (err) {
    console.error("[api/plan/rebudget] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "rebudget_failed", "Could not re-optimise the plan.");
  }
}
