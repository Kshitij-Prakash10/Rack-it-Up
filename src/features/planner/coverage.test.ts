import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { buildPlan, parseRequest } from "@/features/planner";
import { haversineKm } from "@/lib/geo/haversine";
import { getLandmark } from "@/lib/seed/load";
import type { Constraints } from "@/lib/schemas";
import { otherCityIn } from "./coverage";
import { ensureMustVisit, PlannerLocationError, seedFor } from "./plan";

const base = async (text: string) => (await parseRequest({ text, city: null })).constraints;

describe("coverage", () => {
  it("names other cities and states but not Bengaluru or local places", () => {
    expect(otherCityIn("Hyderabad")).toBe("Hyderabad");
    expect(otherCityIn("trip to new delhi!")).toBe("New Delhi");
    expect(otherCityIn("Varanasi ghats")).toBe("Varanasi");
    expect(otherCityIn("Bengaluru")).toBeNull();
    expect(otherCityIn("Koramangala")).toBeNull();
    expect(otherCityIn("Indiranagar hostel")).toBeNull();
    expect(otherCityIn(null)).toBeNull();
  });

  it("refuses a trip whose destination is another city instead of planning Bengaluru", async () => {
    const c: Constraints = { ...(await base("2 days, ₹5000")), originText: "Hyderabad", destinationText: "Varanasi", originLandmarkId: null, destinationLandmarkId: null };
    const err = await buildPlan(c).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PlannerLocationError);
    expect((err as Error).message).toMatch(/can't plan Hyderabad → Varanasi/);
  });

  it("plans Bengaluru when only the origin is another city, and says the inbound trip isn't included", async () => {
    const c: Constraints = { ...(await base("1 day, ₹2000")), originText: "Mumbai", destinationText: "Bengaluru", originLandmarkId: null, destinationLandmarkId: null };
    const { itinerary } = await buildPlan(c);
    expect(itinerary.city).toBe("bengaluru");
    expect(itinerary.warnings.join(" ")).toMatch(/Travel from Mumbai to Bengaluru isn't included/);
  });

  it("refuses a local destination it can't find rather than dropping it silently", async () => {
    const c: Constraints = { ...(await base("1 day, ₹2000")), destinationText: "my cousin's flat", destinationLandmarkId: null };
    await expect(buildPlan(c)).rejects.toThrow(/couldn't find “my cousin's flat” as a destination/);
  });
});

describe("destination-aware plans", () => {
  it("visits an attraction destination on day 1 and stays at the origin", async () => {
    const c: Constraints = { ...(await base("1 day, nature, ₹2000")), originLandmarkId: "koramangala", destinationLandmarkId: "bannerghatta_park" };
    const { itinerary } = await buildPlan(c);
    const day1 = itinerary.items.filter((i) => i.day === 1);
    expect(day1.some((i) => i.kind === "visit" && i.placeLandmarkId === "bannerghatta_park")).toBe(true);
    expect(day1.find((i) => i.kind === "stay")?.placeLandmarkId).toBe("koramangala");
  });

  it("keeps stops nearer a far-out stay than a central default plan", async () => {
    const c: Constraints = { ...(await base("1 day, ₹2000")), originLandmarkId: "majestic", destinationLandmarkId: "whitefield" };
    const { itinerary } = await buildPlan(c);
    const stay = getLandmark("bengaluru", "whitefield")!;
    const stops = itinerary.items.filter((i) => i.kind === "visit" || i.kind === "food");
    const avgKm = stops.reduce((s, i) => s + haversineKm(stay, getLandmark("bengaluru", i.placeLandmarkId!)!), 0) / stops.length;
    expect(itinerary.items.find((i) => i.kind === "stay")?.placeLandmarkId).toBe("whitefield");
    // Cubbon Park / Church Street (the old central default) are 15–16 km away.
    expect(avgKm).toBeLessThan(14);
  });

  it("ensureMustVisit adds the destination to an AI draft that left it out", async () => {
    const c: Constraints = { ...(await base("1 day")), originLandmarkId: "koramangala", destinationLandmarkId: "lalbagh" };
    const draft = [[{ timeSlot: "midday" as const, title: "UB City dining", placeLandmarkId: "ub_city", kind: "food" as const, estCostInr: 800, costEstimated: true, note: null }]];
    const out = ensureMustVisit(draft, c, seedFor("bengaluru"));
    expect(out[0].map((i) => i.placeLandmarkId)).toContain("lalbagh");
    expect(ensureMustVisit(out, c, seedFor("bengaluru"))).toEqual(out);
  });
});
