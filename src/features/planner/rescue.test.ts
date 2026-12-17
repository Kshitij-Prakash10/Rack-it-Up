import { describe, expect, it, vi } from "vitest";
import type { Itinerary, ItineraryItem } from "@/lib/schemas";
import { fallbackParse } from "./fallback";
import { seedFor } from "./plan";
import { rescueTrip } from "./rescue";
import { permittedSlots, SLOT_TIMES } from "./daySchedule";
import { computeTotals } from "./totals";

vi.mock("@/lib/ai/client", () => ({ generateStructured: vi.fn() }));

const city = "bengaluru";
const seed = seedFor(city);
const constraints = { ...fallbackParse("2 day Bengaluru trip budget 5000"), city, departAt: "09:00", days: 2 } as const;
const palace = seed.places.find((p) => p.landmarkId === "bangalore_palace") ?? seed.places.find((p) => p.kind === "visit" && p.bestSlots.includes("morning_peak"))!;
const evening = seed.places.find((p) => p.kind === "visit" && p.bestSlots.includes("evening_peak") && p.landmarkId !== palace.landmarkId)!;
const slot = (id: string, day: number, order: number, patch: Partial<ItineraryItem>): ItineraryItem => ({
  id, day, order, timeSlot: "morning_peak", title: "Base", placeLandmarkId: "mg_road", kind: "stay", estCostInr: 0, costEstimated: false, note: null, ...patch,
});
const visit = (day: number, place: typeof palace, timeSlot: ItineraryItem["timeSlot"]) => slot(`visit-${day}`, day, 1, {
  timeSlot, title: place.name, placeLandmarkId: place.landmarkId, kind: "visit", estCostInr: place.costInr,
});
const itinerary = (items: ItineraryItem[]): Itinerary => ({
  city, days: 2, items, legs: [], budgetInr: 5000, withinBudget: true, totals: computeTotals(items, [], 1, 0), warnings: [],
});
const price = vi.fn(async (from: string, to: string, departAt: string, day: number, id: string) => ({
  leg: { id, day, fromLandmarkId: from, toLandmarkId: to, departAt, chosenMode: "cab" as const, chosenLabel: "Cab", chosenOptionId: "cab", costInr: 100, minutes: 20, co2g: 200 },
  cabG: 200,
}));
const sample = itinerary([
  slot("base-1", 1, 0, {}), visit(1, palace, "morning_peak"), slot("return-1", 1, 2, { timeSlot: "night" }),
  slot("base-2", 2, 0, {}), visit(2, evening, "evening_peak"), slot("return-2", 2, 2, { timeSlot: "night" }),
]);

describe("Trip Rescue", () => {
  it("keeps an unaffected day and leaves the original immutable", async () => {
    const before = structuredClone(sample);
    const result = await rescueTrip(sample, constraints, { kind: "delay", minutes: 30 }, [], seed, price);
    expect(result.status).toBe("ready");
    if (result.status !== "ready") return;
    expect(result.itinerary.items.filter((i) => i.day === 2)).toEqual(sample.items.filter((i) => i.day === 2));
    expect(result.itinerary.legs[0].departAt).toBe("09:30");
    expect(result.itinerary.totals).toEqual(computeTotals(result.itinerary.items, result.itinerary.legs, 1, 400));
    expect(sample).toEqual(before);
    expect(await rescueTrip(sample, constraints, { kind: "delay", minutes: 30 }, [], seed, price)).toEqual(result);
  });

  it("keeps a protected stop after a delay without adding a day", async () => {
    const result = await rescueTrip(sample, constraints, { kind: "delay", minutes: 120 }, ["visit-1"], seed, price);
    expect(result.status).toBe("ready");
    if (result.status !== "ready") return;
    expect(result.itinerary.days).toBe(2);
    expect(result.itinerary.items.some((i) => i.id === "visit-1")).toBe(true);
    expect(result.itinerary.legs.every((l) => l.day !== 1 || l.departAt >= "11:00")).toBe(true);
  });

  it("omits a stop that cannot fit before the final-day deadline", async () => {
    const result = await rescueTrip(sample, constraints, { kind: "finish", time: "14:00" }, [], seed, price);
    expect(result.status).toBe("ready");
    if (result.status !== "ready") return;
    expect(result.changes).toContainEqual(expect.objectContaining({ id: "visit-2", toDay: null }));
    expect(result.itinerary.legs.filter((l) => l.day === 2)).toHaveLength(0);
  });

  it("reports a protected cutoff conflict without silently dropping it", async () => {
    const result = await rescueTrip(sample, constraints, { kind: "finish", time: "14:00" }, ["visit-2"], seed, price);
    expect(result).toEqual({ status: "conflict", reason: "protected", titles: [evening.name] });
  });

  it("keeps day 1 after a previous-evening airport delay across midnight", async () => {
    const airport = slot("airport", 1, 0, { kind: "transit", placeLandmarkId: "blr_airport", timeSlot: "late_night" });
    const items = [airport, ...sample.items.map((i) => i.day === 1 ? { ...i, order: i.order + 1 } : i)];
    const result = await rescueTrip(itinerary(items), { ...constraints, departAt: "23:30" }, { kind: "delay", minutes: 120 }, [], seed, price);
    expect(result.status).toBe("ready");
    if (result.status !== "ready") return;
    expect(result.itinerary.legs[0]).toMatchObject({ day: 1, departAt: "01:30", fromLandmarkId: "blr_airport" });
    expect(result.itinerary.items[1].note).toContain("01:50 IST on day 1");
  });

  it("leaves a later day untouched when a carried stop cannot fit into it", async () => {
    // Day 2 already fills every window the day-1 stop could use, and holds a stop outside its own window,
    // as plans built before rescue sometimes do. A day-1 delay must not rebuild (and trim) day 2.
    const busy = permittedSlots(palace).map((s, i) => slot(`busy-${i}`, 2, i + 1, { timeSlot: s, title: palace.name, placeLandmarkId: palace.landmarkId, kind: "visit" }));
    const outside = (Object.keys(SLOT_TIMES) as ItineraryItem["timeSlot"][]).find((s) => !permittedSlots(evening).includes(s) && !permittedSlots(palace).includes(s))!;
    const odd = slot("odd-2", 2, busy.length + 1, { timeSlot: outside, title: evening.name, placeLandmarkId: evening.landmarkId, kind: "visit" });
    const items = [
      slot("base-1", 1, 0, {}), visit(1, palace, "morning_peak"), slot("return-1", 1, 2, { timeSlot: "night" }),
      slot("base-2", 2, 0, {}), ...busy, odd, slot("return-2", 2, busy.length + 2, { timeSlot: "late_night" }),
    ];
    const result = await rescueTrip(itinerary(items), constraints, { kind: "delay", minutes: 600 }, [], seed, price);
    expect(result.status).toBe("ready");
    if (result.status !== "ready") return;
    expect(result.itinerary.items.filter((i) => i.day === 2)).toEqual(items.filter((i) => i.day === 2));
    expect(result.changes).toContainEqual(expect.objectContaining({ id: "visit-1", toDay: null }));
  });

  it("reports unavailable mandatory transfers", async () => {
    const airport = slot("airport", 1, 0, { kind: "transit", placeLandmarkId: "blr_airport" });
    const items = [airport, ...sample.items.map((i) => i.day === 1 ? { ...i, order: i.order + 1 } : i)];
    const result = await rescueTrip(itinerary(items), constraints, { kind: "delay", minutes: 30 }, [], seed, async () => null);
    expect(result).toMatchObject({ status: "conflict", reason: "route" });
  });
});
