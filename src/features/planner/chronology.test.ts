import { beforeEach, describe, expect, it, vi } from "vitest";
import { PlanResponse, type Leg } from "@/lib/schemas";
import { fallbackParse } from "./fallback";
import { buildPlan } from "./plan";

const { compareLeg, generateStructured } = vi.hoisted(() => ({
  compareLeg: vi.fn(),
  generateStructured: vi.fn(),
}));
vi.mock("@/features/transport", () => ({ compareLeg }));
vi.mock("@/lib/ai/client", () => ({ generateStructured }));

function ride(minutes: number) {
  const cab = {
    id: "cab", label: "Cab", modes: ["cab"], segments: [{ mode: "cab", km: 4 }],
    costMinInr: 80, costMaxInr: 120, co2g: 300, minutes, excluded: false,
  };
  return { options: [cab], recommendedId: cab.id };
}

async function airportPlan(departAt: string, days = 1) {
  const result = await buildPlan({
    ...fallbackParse("1 day Bangalore budget 3000"),
    originLandmarkId: "blr_airport",
    destinationLandmarkId: "indiranagar",
    days,
    departAt,
  });
  return PlanResponse.parse(result);
}

function assertChronology(legs: Leg[], previousEvening: boolean) {
  let ready = -1440;
  for (const [index, leg] of legs.entries()) {
    const dayOffset = index === 0 && previousEvening ? -1 : leg.day - 1;
    const [hour, minute] = leg.departAt.split(":").map(Number);
    const departure = dayOffset * 1440 + hour * 60 + minute;
    expect(departure).toBeGreaterThanOrEqual(ready);
    ready = departure + leg.minutes;
  }
}

describe("arrival chronology", () => {
  beforeEach(() => {
    generateStructured.mockReset().mockResolvedValue(null);
    compareLeg.mockReset().mockResolvedValue(ride(20));
  });

  it.each([
    ["08:30", "09:59", "morning_peak", false],
    ["14:00", "15:29", "midday", false],
    ["16:59", "18:28", "evening_peak", false],
    ["17:00", "18:29", "evening_peak", true],
    ["22:00", "23:29", "late_night", true],
    ["23:30", "00:59", "late_night", true],
  ] as const)("schedules the fallback plan after a %s transfer", async (time, arrival, slot, previous) => {
    compareLeg.mockResolvedValueOnce(ride(89));
    const { source, itinerary } = await airportPlan(time);
    expect(source).toBe("fallback");
    const { items, legs } = itinerary;
    expect(legs[0].departAt).toBe(time);
    expect(items[1].timeSlot).toBe(slot);
    expect(items[1].note).toContain(arrival);
    expect(items[1].note).toContain(previous && time !== "23:30" ? "before day 1" : "on day 1");
    expect(items[0].note?.includes("evening before") ?? false).toBe(previous);
    expect(legs.length).toBeGreaterThan(1);
    assertChronology(legs, previous);
    if (previous) expect(legs[1].departAt).toBe("09:30");
  });

  it("drops missed paid stops from a mocked AI draft and charges only the retained rides", async () => {
    const visit = { day: 1, kind: "visit", note: null, estCostInr: 999 };
    generateStructured.mockResolvedValue({ provider: "mock", data: { items: [
      { ...visit, order: 1, timeSlot: "morning_peak", title: "Lalbagh", placeLandmarkId: "lalbagh" },
      { ...visit, order: 2, timeSlot: "evening_peak", title: "Lake", placeLandmarkId: "ulsoor_lake" },
      { ...visit, order: 3, timeSlot: "night", title: "Dinner", kind: "food", placeLandmarkId: "vv_puram" },
    ] } });
    compareLeg.mockResolvedValueOnce(ride(89)).mockResolvedValueOnce(ride(180)).mockResolvedValueOnce(ride(150));
    const { source, itinerary } = await airportPlan("14:00");
    expect(source).toBe("live");
    const { items, legs, totals, warnings } = itinerary;
    expect(items.map((item) => item.placeLandmarkId)).toEqual(["blr_airport", "indiranagar", "ulsoor_lake", "indiranagar"]);
    expect(items[2].timeSlot).toBe("night");
    expect(warnings.join(" ")).toContain("20:30");
    expect(legs[2].departAt).toBe("21:30"); // 17:30 + 180 min travel + 60 min at the lake
    expect(warnings.join(" ")).toMatch(/Lalbagh.*VV Puram.*midnight/);
    expect(totals).toEqual({ activitiesInr: 700, transportInr: 300, totalInr: 1000, co2g: 900, co2AllCabG: 900 });
    assertChronology(legs, false);
  });

  it("keeps an early activity without an airport transfer", async () => {
    generateStructured.mockResolvedValue({ provider: "mock", data: { items: [
      { day: 1, order: 1, timeSlot: "early_morning", title: "Lalbagh", placeLandmarkId: "lalbagh", kind: "visit", note: null, estCostInr: 30 },
    ] } });
    const { itinerary } = await buildPlan(fallbackParse("1 day Bangalore"));
    expect(itinerary.items[0].timeSlot).toBe("early_morning");
    expect(itinerary.items[1]).toMatchObject({ placeLandmarkId: "lalbagh", timeSlot: "early_morning" });
    expect(itinerary.legs[0].departAt).toBe("06:30");
  });

  it.each(["transfer", "return"])("stops a partial plan after a failed required %s", async (failure) => {
    compareLeg.mockImplementation(async ({ fromLandmarkId, toLandmarkId, departAt }) => {
      const outbound = fromLandmarkId === "blr_airport";
      const returning = toLandmarkId === "indiranagar" && departAt >= "21:00";
      if (failure === "transfer" ? outbound : returning) throw new Error("No route");
      return ride(20);
    });
    const { itinerary } = await airportPlan("14:00", 2);
    expect(itinerary.warnings.join(" ")).toContain("totals are partial");
    expect(itinerary.items.every((item) => item.day === 1)).toBe(true);
    expect(itinerary.items.at(-1)?.kind).not.toBe("stay");
    expect(itinerary.legs.length === 0).toBe(failure === "transfer");
  });

  it("labels a return after midnight and resumes day 2 on its own clock", async () => {
    compareLeg.mockImplementation(async ({ toLandmarkId, departAt }) =>
      ride(toLandmarkId === "indiranagar" && departAt >= "21:00" ? 140 : 20),
    );
    const { itinerary } = await airportPlan("14:00", 2);
    expect(itinerary.items.filter((item) => item.day === 1).at(-1)?.note).toContain("on day 2");
    expect(itinerary.legs.find((leg) => leg.day === 2)?.departAt).toBe("09:30");
    assertChronology(itinerary.legs, false);
  });
});
