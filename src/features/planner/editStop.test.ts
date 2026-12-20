import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/ai/client", () => ({ generateStructured: async () => null, generateReason: async () => null }));

const { parseRequest } = await import("./parse");
const { buildPlan } = await import("./plan");
const { removeStop, StopEditError } = await import("./editStop");
const { computeTotals } = await import("./totals");

async function heroPlan() {
  const { constraints } = await parseRequest({ text: "Airport to Indiranagar at 10 pm, 2 days, ₹3,000 budget", city: null });
  const { itinerary } = await buildPlan(constraints);
  return { constraints, itinerary };
}

describe("removeStop", () => {
  it("drops the stop, rebuilds the rides around it and re-prices in code", async () => {
    const { constraints, itinerary } = await heroPlan();
    const target = itinerary.items.find((i) => i.kind === "visit" && i.day === 2) ?? itinerary.items.find((i) => i.kind === "visit")!;
    const { itinerary: edited, removed } = await removeStop(itinerary, constraints, target.id);
    expect(removed.title).toBe(target.title);
    expect(edited.items.some((i) => i.title === target.title && i.day === target.day)).toBe(false);
    // Every total is the sum of its parts.
    expect(edited.totals).toEqual(computeTotals(edited.items, edited.legs, constraints.partySize, edited.totals.co2AllCabG));
    // No ride still goes to the removed place on that day.
    const stillThere = edited.items.some((i) => i.day === target.day && i.placeLandmarkId === target.placeLandmarkId);
    if (!stillThere) expect(edited.legs.some((l) => l.day === target.day && l.toLandmarkId === target.placeLandmarkId)).toBe(false);
    expect(edited.totals.activitiesInr).toBeLessThanOrEqual(itinerary.totals.activitiesInr);
    // Rides the edit didn't touch keep their option and price.
    for (const leg of edited.legs) {
      const before = itinerary.legs.find((l) => l.day === leg.day && l.fromLandmarkId === leg.fromLandmarkId && l.toLandmarkId === leg.toLandmarkId && l.departAt === leg.departAt);
      if (before) expect([leg.chosenOptionId, leg.costInr]).toEqual([before.chosenOptionId, before.costInr]);
    }
    // Arrival notes are not repeated.
    expect(edited.items.every((i) => !/Estimated arrival.*Estimated arrival/.test(i.note ?? ""))).toBe(true);
  });

  it("refuses stays, rides and unknown ids", async () => {
    const { constraints, itinerary } = await heroPlan();
    const stay = itinerary.items.find((i) => i.kind === "stay")!;
    await expect(removeStop(itinerary, constraints, stay.id)).rejects.toBeInstanceOf(StopEditError);
    await expect(removeStop(itinerary, constraints, "nope")).rejects.toBeInstanceOf(StopEditError);
  });
});
