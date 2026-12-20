import { describe, expect, it } from "vitest";
import type { ItineraryItem, Leg } from "@/lib/schemas";
import { spreadPins, stopOrder, tripAll, tripDay } from "./tripStops";

const leg = (id: string, from: string, to: string, day = 1): Leg => ({
  id, day, fromLandmarkId: from, toLandmarkId: to, departAt: "09:30", chosenMode: "auto", chosenOptionId: "auto", chosenLabel: "Auto", costInr: 50, minutes: 10, co2g: 100,
});
const item = (order: number, placeLandmarkId: string | null, day = 1): ItineraryItem => ({
  id: `i${day}-${order}`, day, order, timeSlot: "midday", title: "x", placeLandmarkId, kind: "visit", estCostInr: 0, costEstimated: false, note: null,
});
const places: Record<string, { name: string; lat: number | null; lon: number | null }> = {
  hostel: { name: "Hostel", lat: 1, lon: 1 }, fort: { name: "Fort", lat: 2, lon: 2 }, cafe: { name: "Cafe", lat: null, lon: null },
};

describe("trip map stops", () => {
  const plan = {
    items: [item(3, "hostel"), item(0, "hostel"), item(1, "fort"), item(2, "cafe"), item(0, "museum", 2)],
    legs: [leg("a", "hostel", "fort"), leg("b", "fort", "cafe"), leg("c", "cafe", "hostel"), leg("d", "hostel", "museum", 2)],
  };

  it("numbers places in travel order, once each, per day", () => {
    expect(stopOrder(plan, 1)).toEqual(["hostel", "fort", "cafe"]);
    expect(stopOrder(plan, 2)).toEqual(["hostel", "museum"]);
  });

  it("all days: every day's stops tagged with the day, unique keys, numbers as in each day's list", () => {
    const withMuseum: typeof places = { ...places, museum: { name: "Museum", lat: 3, lon: 3 } };
    const { stops, lines } = tripAll({ ...plan, days: 2 }, (id) => withMuseum[id]);
    expect(stops.map((s) => [s.day, s.id, s.n])).toEqual([[1, "hostel", 1], [1, "fort", 2], [2, "hostel", 1], [2, "museum", 2]]);
    expect(new Set(stops.map((s) => s.key)).size).toBe(stops.length);
    expect(lines.map((l) => l.id)).toEqual(["a", "d"]);
  });

  it("uses item order when a day has no rides", () => {
    expect(stopOrder({ items: [item(2, "fort"), item(1, "hostel"), item(3, null)], legs: [] }, 1)).toEqual(["hostel", "fort"]);
  });

  it("leaves out places without coordinates but keeps the list's numbers", () => {
    const { stops, lines } = tripDay({ ...plan, legs: [leg("a", "hostel", "cafe"), leg("b", "cafe", "fort"), leg("c", "fort", "hostel")] }, 1, (id) => places[id]);
    expect(stops.map((s) => [s.id, s.n])).toEqual([["hostel", 1], ["fort", 3]]);
    expect(lines.map((l) => l.id)).toEqual(["c"]);
  });

  it("nudges crowded pins apart and leaves the others alone", () => {
    const points = [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 0 }, { x: 12, y: 4 }, { x: 300, y: 300 }];
    const nudges = spreadPins(points, 28);
    const at = points.map((p, i) => ({ x: p.x + nudges[i][0], y: p.y + nudges[i][1] }));
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) expect(Math.hypot(at[i].x - at[j].x, at[i].y - at[j].y)).toBeGreaterThan(24);
    expect(nudges[4]).toEqual([0, 0]);
  });
});
