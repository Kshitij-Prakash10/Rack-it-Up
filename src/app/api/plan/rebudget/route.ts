import { NextResponse } from "next/server";
import { rebudget } from "@/features/planner";
import { defaultAlternatives } from "@/features/planner/alternatives";
import { computeTotals, inferPartySize } from "@/features/planner/totals";
import { rateLimited } from "@/lib/http/ratelimit";
import { errorResponse, parseBody } from "@/lib/http/respond";
import { RebudgetRequest } from "@/lib/schemas";
import { getLandmark } from "@/lib/seed/load";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_BUDGET_INR = 1_000_000;
const MAX_ENTRIES = 60;
const itinerarySchema = RebudgetRequest.shape.itinerary;
const BoundedRebudgetRequest = RebudgetRequest.extend({
  newBudgetInr: RebudgetRequest.shape.newBudgetInr.max(MAX_BUDGET_INR),
  itinerary: itinerarySchema.extend({
    budgetInr: RebudgetRequest.shape.newBudgetInr.max(MAX_BUDGET_INR).nullable(),
    items: itinerarySchema.shape.items.max(MAX_ENTRIES),
    legs: itinerarySchema.shape.legs.max(MAX_ENTRIES),
  }),
});

export async function POST(req: Request) {
  const limited = rateLimited(req, "rebudget");
  if (limited) return limited;
  const body = await parseBody(req, BoundedRebudgetRequest, 128 * 1024);
  if (!body.ok) return body.response;

  const { itinerary } = body.data;
  const { city, items, legs, totals } = itinerary;
  const costs = [
    totals.activitiesInr, totals.transportInr, totals.totalInr,
    ...items.map((item) => item.estCostInr ?? 0), ...legs.map((leg) => leg.costInr),
  ];
  if (costs.some((cost) => !Number.isFinite(cost) || cost < 0)) {
    return errorResponse(400, "invalid_request", "Itinerary costs must be finite and non-negative.");
  }
  const landmarks = [...items.map((item) => item.placeLandmarkId), ...legs.flatMap((leg) => [leg.fromLandmarkId, leg.toLandmarkId])];
  if (landmarks.some((id) => id !== null && !getLandmark(city, id))) {
    return errorResponse(400, "invalid_request", "Itinerary references an unknown landmark.");
  }

  try {
    const partySize = inferPartySize(itinerary);
    // Party size unknown: don't reprice per person (it would charge one rider for a group's legs).
    // The planner refuses to re-plan and echoes the itinerary unchanged with a warning.
    if (partySize === null) return NextResponse.json(rebudget(body.data));
    const repriced: typeof legs = [];
    let cabCo2g = 0;
    for (const leg of legs) {
      const alternatives = defaultAlternatives(leg, { city, partySize });
      const chosen = alternatives.find((option) => option.optionId === leg.chosenOptionId);
      if (!chosen) {
        return errorResponse(400, "invalid_request", "Itinerary references an unavailable transport option. Build a new plan first.");
      }
      cabCo2g += alternatives.find((option) => option.optionId === "cab")?.co2g ?? chosen.co2g;
      repriced.push({
        ...leg,
        chosenMode: chosen.mode,
        chosenLabel: chosen.label,
        costInr: chosen.costInr,
        minutes: chosen.minutes,
        co2g: chosen.co2g,
      });
    }
    const priced = { ...itinerary, legs: repriced, totals: computeTotals(items, repriced, partySize, cabCo2g) };
    return NextResponse.json(rebudget({ ...body.data, itinerary: priced }));
  } catch (err) {
    console.error("[api/plan/rebudget] failed:", (err as Error).message?.slice(0, 200));
    return errorResponse(500, "rebudget_failed", "Could not re-optimise the plan.");
  }
}
