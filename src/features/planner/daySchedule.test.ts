import { describe, expect, it } from "vitest";
import { getPlaces } from "@/lib/seed/load";
import { dayOneStart, fitsSlot, openSlots, permittedSlots, placeMustVisit, placeVisit, slotList, slotStart } from "./daySchedule";
import type { ActivityDraft, PlannerPlace } from "./template";

const places = getPlaces("bengaluru") as PlannerPlace[];
const place = (id: string) => places.find((p) => p.id === id)!;
const zoo = place("pl_bannerghatta"); // visit, 180 min, best morning_peak / midday
const cafe: ActivityDraft = { timeSlot: "morning_peak", title: "Café", placeLandmarkId: "indiranagar", kind: "food", estCostInr: 500, costEstimated: true, note: null };

describe("day 1 start bound", () => {
  it.each([
    ["17:00", false, 1020],
    ["00:15", false, 15],
    ["14:00", true, 840],
    ["22:00", true, null], // hub arrival the evening before: sightseeing starts next morning
    ["17:00", true, null],
  ] as const)("%s (hub %s) bounds day 1 at %s", (time, hub, bound) => {
    expect(dayOneStart(time, hub)).toBe(bound);
  });

  it("is unbounded without a stated time", () => {
    expect(dayOneStart(null, false)).toBeNull();
    expect(openSlots(null)).toEqual(["morning_peak", "midday", "evening_peak", "night"]);
  });

  it("closes slots that a stated start has passed", () => {
    expect(openSlots(17 * 60)).toEqual(["evening_peak", "night"]);
    expect(openSlots(15)).toEqual(["morning_peak", "midday", "evening_peak", "night"]);
    expect(openSlots(23 * 60 + 30)).toEqual([]);
    expect(slotStart("evening_peak", 17 * 60 + 45)).toBe(17 * 60 + 45);
    expect(slotStart("midday", 17 * 60)).toBeNull();
  });

  it("needs the seeded visit duration to end before midnight", () => {
    expect(fitsSlot({ durationMin: 90 }, "night", 22 * 60)).toBe(true);
    expect(fitsSlot({ durationMin: 120 }, "night", 22 * 60)).toBe(false);
  });
});

describe("must-visit placement", () => {
  it("uses only the place's seeded slots", () => {
    expect(permittedSlots(zoo)).toEqual(["morning_peak", "midday"]);
    expect(slotList(zoo)).toBe("morning or midday");
  });

  it("moves to a later slot on day 1, then to a later day, else nowhere", () => {
    expect(placeVisit(zoo, 1, 12 * 60)).toEqual({ day: 1, slot: "midday" });
    expect(placeVisit(zoo, 2, 17 * 60)).toEqual({ day: 2, slot: "morning_peak" });
    expect(placeVisit(zoo, 1, 17 * 60)).toBeNull();
  });

  it("relocates a draft's missed must-visit and leaves a fitting one alone", () => {
    const zooDraft: ActivityDraft = { ...cafe, title: zoo.name, placeLandmarkId: zoo.landmarkId, kind: "visit", estCostInr: zoo.costInr };
    const evening: ActivityDraft = { ...cafe, timeSlot: "evening_peak" };
    const moved = placeMustVisit([[zooDraft, evening], [cafe]], zoo, 17 * 60);
    expect(moved[0]).toEqual([evening]);
    expect(moved[1].map((i) => i.title)).toEqual([zoo.name]); // replaces day 2's morning café
    expect(placeMustVisit(moved, zoo, 17 * 60)).toEqual(moved);
    expect(placeMustVisit([[zooDraft, evening]], zoo, 17 * 60)).toEqual([[evening]]);
    expect(placeMustVisit([[evening]], zoo, null)[0].map((i) => i.timeSlot)).toEqual(["morning_peak", "evening_peak"]);
  });
});
