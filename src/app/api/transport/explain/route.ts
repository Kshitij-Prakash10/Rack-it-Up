import { NextResponse } from "next/server";
import { z } from "zod";
import { demoMode } from "@/lib/ai/providers";
import { TransportRequest } from "@/lib/schemas";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { rateLimited } from "@/lib/http/ratelimit";
import { explainTransport, TransportInputError } from "@/features/transport";

export const runtime = "nodejs";
export const maxDuration = 20;

/** The comparison request plus the rain chance that comparison used, so the breakdown reproduces its ranking. */
const ExplainRequest = TransportRequest.extend({ precipProbability: z.number().min(0).max(100).nullable().default(null) });

export async function POST(req: Request) {
  const limited = rateLimited(req, "transport-explain");
  if (limited) return limited;
  const body = await parseBody(req, ExplainRequest);
  if (!body.ok) return body.response;
  try {
    const { precipProbability, ...leg } = body.data;
    const result = await explainTransport(leg, { network: !demoMode(), precipProbability });
    if (!result) return errorResponse(400, "same_place", "The start and destination are the same place.");
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof TransportInputError) return errorResponse(400, err.code, err.message);
    console.error("[api/transport/explain] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "explain_failed", "Could not build the calculation right now.");
  }
}
