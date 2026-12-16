import { describe, expect, it } from "vitest";
import { getLandmark, getPlaces } from "@/lib/seed/load";
import { ItineraryItem } from "@/lib/schemas";
import { fallbackParse } from "./fallback";
import { templateItems, type PlannerSeed } from "./template";

const seed: PlannerSeed = { places: getPlaces("bengaluru"), landmark: (id) => getLandmark("bengaluru", id) };
const priya = { ...fallbackParse("Kal Bangalore ghoomna hai, budget 3000, raat ko safe travel chahiye"), originLandmarkId: null, destinationLandmarkId: null };

describe("templateItems", () => {
  it("builds valid, deterministic days that start and end at the stay", () => {
    const items = templateItems(priya, seed);
    expect(items.every((i) => ItineraryItem.safeParse(i).success)).toBe(true);
    expect(templateItems(priya, seed)).toEqual(items);
    for (const day of [1, 2]) {
      const d = items.filter((i) => i.day === day).sort((a, b) => a.order - b.order);
      expect(d[0].kind).toBe("stay");
      expect(d[0].placeLandmarkId).toBe("indiranagar");
      expect(d.at(-1)!.kind).toBe("stay");
      const acts = d.filter((i) => i.kind === "visit" || i.kind === "food");
      expect(acts.length).toBeGreaterThanOrEqual(3);
      expect(acts.length).toBeLessThanOrEqual(4);
    }
    const titles = items.filter((i) => i.kind !== "stay").map((i) => i.title);
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
  });

  it("honours interests and stays at the destination; arrival item when starting at the airport", () => {
    const c = { ...fallbackParse("3 days, history and food, no budget"), originLandmarkId: "blr_airport", destinationLandmarkId: "koramangala" };
    const items = templateItems(c, seed);
    expect(items[0]).toMatchObject({ kind: "transit", placeLandmarkId: "blr_airport", day: 1 });
    expect(items[1]).toMatchObject({ kind: "stay", placeLandmarkId: "koramangala" });
    const day1 = items.filter((i) => i.day === 1 && (i.kind === "visit" || i.kind === "food"));
    expect(day1).toHaveLength(4);
    const tagged = items.filter((i) => i.kind === "visit" || i.kind === "food").map((i) => seed.places.find((p) => p.name === i.title)!);
    expect(tagged.filter((p) => p.interests.some((t) => t === "history" || t === "food")).length).toBeGreaterThanOrEqual(8);
    expect(new Set(items.map((i) => i.day))).toEqual(new Set([1, 2, 3]));
  });

  it("fills day 1 only from slots after a stated start and moves the must-visit to its first fitting day", () => {
    const c = { ...fallbackParse("2 days Bangalore, start at 5 pm"), originLandmarkId: "koramangala", destinationLandmarkId: "bannerghatta_park" };
    const items = templateItems(c, seed);
    const acts = (day: number) => items.filter((i) => i.day === day && (i.kind === "visit" || i.kind === "food"));
    expect(items[0]).toMatchObject({ kind: "stay", placeLandmarkId: "koramangala", timeSlot: "evening_peak" });
    expect(acts(1).map((i) => i.timeSlot)).toEqual(["evening_peak", "night"]);
    expect(acts(2)[0]).toMatchObject({ title: "Bannerghatta Biological Park (zoo)", timeSlot: "morning_peak" });
    expect(items.filter((i) => i.placeLandmarkId === "bannerghatta_park")).toHaveLength(1);
    const oneDay = templateItems({ ...c, days: 1 }, seed);
    expect(oneDay.some((i) => i.placeLandmarkId === "bannerghatta_park")).toBe(false);
  });

  it("plans no day-1 activities or return ride after a 23:30 start, but keeps a hub's previous-evening morning", () => {
    const late = templateItems({ ...priya, departAt: "23:30" }, seed);
    expect(late.filter((i) => i.day === 1).map((i) => i.kind)).toEqual(["stay"]);
    expect(late.filter((i) => i.day === 2 && i.kind !== "stay").length).toBeGreaterThanOrEqual(3);
    const hub = templateItems({ ...priya, originLandmarkId: "blr_airport", destinationLandmarkId: "indiranagar", departAt: "22:00" }, seed);
    expect(hub.find((i) => i.day === 1 && (i.kind === "visit" || i.kind === "food"))?.timeSlot).toBe("morning_peak");
  });

  it("picks only stops whose seeded visit ends before midnight", () => {
    const items = templateItems({ ...priya, days: 1, departAt: "22:00" }, seed);
    for (const item of items.filter((i) => i.kind === "visit" || i.kind === "food")) {
      const place = seed.places.find((p) => p.name === item.title)!;
      expect(22 * 60 + place.durationMin).toBeLessThan(24 * 60);
    }
  });
});
