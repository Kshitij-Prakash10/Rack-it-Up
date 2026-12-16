import { describe, expect, it } from "vitest";
import { TransportRequest } from "@/lib/schemas";
import { compareDepartures, shiftTime, suggestDeparture, type DepartureSlot } from "./departures";
import { compareLeg } from "./index";

const slot = (at: string, minutes: number, cost: number, night = false): DepartureSlot => ({
  at, minutes, costMinInr: cost, costMaxInr: cost, costEstimated: true, label: "Cab (app)", night,
});

describe("shiftTime", () => {
  it("wraps at midnight both ways", () => {
    expect(shiftTime("00:30", -60)).toBe("23:30");
    expect(shiftTime("23:00", 120)).toBe("01:00");
    expect(shiftTime("09:05", 30)).toBe("09:35");
  });
});

describe("suggestDeparture", () => {
  it("picks the biggest time saving, then the nearest time", () => {
    const slots = [slot("10:30", 60, 300), slot("11:00", 40, 250), slot("11:30", 40, 250)];
    expect(suggestDeparture(slots, "10:30", "standard")).toEqual({ suggestion: { at: "11:00", minutesSaved: 20, inrSaved: 50 }, nightSkipped: false });
  });

  it("never trades money for time or time for money", () => {
    const slots = [slot("10:30", 60, 300), slot("11:00", 40, 320), slot("11:30", 70, 100)];
    expect(suggestDeparture(slots, "10:30", "standard").suggestion).toBeNull();
  });

  it("ignores gains too small to mean anything", () => {
    expect(suggestDeparture([slot("10:30", 60, 300), slot("11:00", 56, 291)], "10:30", "standard").suggestion).toBeNull();
  });

  it("doesn't push a traveller into the night when night rules are on", () => {
    const slots = [slot("20:30", 60, 300), slot("21:00", 40, 250, true)];
    expect(suggestDeparture(slots, "20:30", "high")).toEqual({ suggestion: null, nightSkipped: true });
    expect(suggestDeparture(slots, "20:30", "standard").suggestion?.at).toBe("21:00");
  });
});

describe("compareDepartures", () => {
  const req = (departAt: string, over: Partial<TransportRequest> = {}) =>
    TransportRequest.parse({ city: "bengaluru", fromLandmarkId: "majestic", toLandmarkId: "indiranagar", departAt, ...over });

  it("agrees with the main comparison at the chosen time", async () => {
    const r = req("10:30");
    const [times, main] = await Promise.all([compareDepartures(r), compareLeg(r)]);
    expect(times.slots.map((s) => s.at)).toEqual(["09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30"]);
    const pick = main.options.find((o) => o.id === main.recommendedId)!;
    expect(times.slots[2]).toMatchObject({ label: pick.label, minutes: pick.minutes, costMinInr: pick.costMinInr, costMaxInr: pick.costMaxInr });
  });

  it("suggests leaving after the morning peak for an airport cab", async () => {
    const times = await compareDepartures(req("10:30", { fromLandmarkId: "blr_airport", preference: "fastest" }));
    expect(times.suggestion?.at).toBe("11:00");
    expect(times.suggestion!.minutesSaved).toBeGreaterThanOrEqual(5);
  });

  it("returns nothing when both ends are the same place", async () => {
    expect(await compareDepartures(req("10:30", { toLandmarkId: "majestic" }))).toEqual({ slots: [], suggestion: null, nightSkipped: false });
  });
});
