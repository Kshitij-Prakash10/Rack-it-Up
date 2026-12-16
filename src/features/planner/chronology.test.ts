import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPlaces } from "@/lib/seed/load";
import { PlanResponse, type Constraints, type Itinerary, type Leg } from "@/lib/schemas";
import { SLOT_TIMES } from "./daySchedule";
import { fallbackParse } from "./fallback";
import { parseRequest } from "./parse";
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

const BLR = getPlaces("bengaluru");
const clock = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const LIVE_REQUEST = "Plan 2 days of sightseeing from Koramangala to Bannerghatta Biological Park, start at 5 pm, budget 5000";
const ZOO = "Bannerghatta Biological Park (zoo)";

/** The mocked model answers only the plan call, so parsing stays rule-based. */
function draftOnly(draft: unknown) {
  generateStructured.mockImplementation(async ({ feature }: { feature: string }) => (feature === "plan" ? draft : null));
}

async function planFor(text: string, patch: Partial<Constraints> = {}) {
  const { constraints } = await parseRequest({ text, city: null });
  const c = { ...constraints, ...patch };
  return { c, ...PlanResponse.parse(await buildPlan(c)) };
}

/**
 * Walks items and legs together: every leg joins two consecutive stops of its day
 * (no orphaned legs), no ride leaves before the stated start or before the
 * previous ride plus the seeded visit ends (no overlaps), and only kept stops
 * are charged.
 */
function assertSchedule(itinerary: Itinerary, opts: { bound: number | null; previousEvening?: boolean; partySize?: number }) {
  const { items, legs, totals } = itinerary;
  let k = 0;
  let ready = -1440;
  for (let day = 1; day <= itinerary.days; day++) {
    const dayItems = items.filter((i) => i.day === day);
    if (dayItems.length === 0) continue;
    const start = (day - 1) * 1440;
    ready = Math.max(ready, day === 1 && opts.previousEvening ? -1440 : start);
    let at = dayItems[0].placeLandmarkId;
    for (const item of dayItems.slice(1)) {
      const duration = item.kind === "visit" || item.kind === "food" ? BLR.find((p) => p.name === item.title)!.durationMin : 0;
      if (item.placeLandmarkId === at) {
        ready = Math.max(ready, start + clock(SLOT_TIMES[item.timeSlot])) + duration;
        continue;
      }
      const leg = legs[k++];
      expect(leg).toMatchObject({ day, fromLandmarkId: at, toLandmarkId: item.placeLandmarkId });
      let depart = start + clock(leg.departAt) - (k === 1 && opts.previousEvening ? 1440 : 0);
      if (depart < ready - 720) depart += 1440; // clock wrapped past midnight
      expect(depart, `${leg.id} leaves before the previous stop ends`).toBeGreaterThanOrEqual(ready);
      if (day === 1 && opts.bound !== null) expect(depart, `${leg.id} leaves before the stated start`).toBeGreaterThanOrEqual(opts.bound);
      ready = depart + leg.minutes + duration;
      at = item.placeLandmarkId;
    }
  }
  expect(k, "orphaned legs").toBe(legs.length);
  const perHead = items.reduce((sum, i) => sum + (i.estCostInr ?? 0), 0);
  expect(totals.activitiesInr).toBe(perHead * (opts.partySize ?? 1));
  expect(totals.transportInr).toBe(legs.reduce((sum, l) => sum + l.costInr, 0));
  expect(totals.totalInr).toBe(totals.activitiesInr + totals.transportInr);
  for (const w of itinerary.warnings) {
    const omitted = /omitted (.+?) because|^(.+?) is left out/.exec(w);
    const title = omitted?.[1] ?? omitted?.[2];
    if (title && !itinerary.warnings.some((m) => m.startsWith(`Moved ${title}`))) {
      expect(items.map((i) => i.title), `${title} is omitted but still charged`).not.toContain(title);
    }
  }
}

describe("stated start times", () => {
  beforeEach(() => {
    generateStructured.mockReset().mockResolvedValue(null);
    compareLeg.mockReset().mockResolvedValue(ride(20));
  });

  it("starts the live 5 pm Bannerghatta request at 17:00 and moves the zoo to day 2 morning", async () => {
    const { c, source, itinerary } = await planFor(LIVE_REQUEST);
    expect(c.departAt).toBe("17:00");
    expect(source).toBe("fallback");
    expect(itinerary.legs[0]).toMatchObject({ day: 1, fromLandmarkId: "koramangala", departAt: "17:00" });
    const day1 = itinerary.items.filter((i) => i.day === 1 && (i.kind === "visit" || i.kind === "food"));
    expect(day1.length).toBeGreaterThan(0);
    expect(day1.every((i) => i.timeSlot === "evening_peak" || i.timeSlot === "night")).toBe(true);
    expect(itinerary.items.filter((i) => i.title === ZOO)).toMatchObject([{ day: 2, timeSlot: "morning_peak" }]);
    expect(itinerary.warnings).toContain(`${ZOO} is planned for day 2 because day 1 starts at 17:00.`);
    expect(itinerary.items.at(-1)).toMatchObject({ day: 2, kind: "stay", placeLandmarkId: "koramangala" });
    assertSchedule(itinerary, { bound: 17 * 60 });
  });

  it("moves a model draft's day-1 morning zoo to day 2 and drops a passed paid stop without charging it", async () => {
    const item = { kind: "visit", note: null, estCostInr: 999 };
    draftOnly({ provider: "mock", data: { items: [
      { ...item, day: 1, order: 1, timeSlot: "morning_peak", title: ZOO, placeLandmarkId: "bannerghatta_park" },
      { ...item, day: 1, order: 2, timeSlot: "midday", title: "Lalbagh", placeLandmarkId: "lalbagh" },
      { ...item, day: 1, order: 3, timeSlot: "night", title: "Dinner", kind: "food", placeLandmarkId: "shivajinagar" },
      { ...item, day: 2, order: 1, timeSlot: "morning_peak", title: "Cubbon Park", placeLandmarkId: "cubbon_park" },
      { ...item, day: 2, order: 2, timeSlot: "evening_peak", title: "Lake", placeLandmarkId: "ulsoor_lake" },
    ] } });
    const { source, itinerary } = await planFor(LIVE_REQUEST);
    expect(source).toBe("live");
    const prompt = (generateStructured.mock.calls.find(([o]) => o.feature === "plan")![0] as { prompt: string }).prompt;
    expect(prompt).toContain("Day 1 starts at 17:00. Day 1 time slots still open: evening_peak, night.");
    expect(prompt).toContain("MUST-VISIT on day 2, timeSlot morning_peak");
    expect(itinerary.items.filter((i) => i.title === ZOO)).toMatchObject([{ day: 2, timeSlot: "morning_peak" }]);
    expect(itinerary.items.some((i) => i.placeLandmarkId === "lalbagh")).toBe(false);
    expect(itinerary.warnings.join(" ")).toMatch(/Day 1 omitted Lalbagh Botanical Garden .* time slot had passed/);
    expect(itinerary.legs[0]).toMatchObject({ day: 1, fromLandmarkId: "koramangala", toLandmarkId: "shivajinagar", departAt: "21:00" });
    assertSchedule(itinerary, { bound: 17 * 60 });
  });

  it("explains a must-visit that fits no permitted slot and charges nothing for it", async () => {
    for (const draft of [null, { provider: "mock", data: { items: [
      { day: 1, order: 1, timeSlot: "morning_peak", title: ZOO, placeLandmarkId: "bannerghatta_park", kind: "visit", note: null, estCostInr: 120 },
      { day: 1, order: 2, timeSlot: "night", title: "Dinner", placeLandmarkId: "shivajinagar", kind: "food", note: null, estCostInr: 200 },
    ] } }]) {
      draftOnly(draft);
      // Interests keep this a sightseeing plan rather than a direct A-to-B route.
      const { itinerary } = await planFor(LIVE_REQUEST, { days: 1, interests: ["nature"] });
      expect(itinerary.items.some((i) => i.placeLandmarkId === "bannerghatta_park")).toBe(false);
      expect(itinerary.legs.some((l) => l.toLandmarkId === "bannerghatta_park")).toBe(false);
      expect(itinerary.warnings).toContain(`${ZOO} is left out: its usual morning or midday visit doesn't fit after your 17:00 start.`);
      assertSchedule(itinerary, { bound: 17 * 60 });
    }
  });

  it("moves a must-visit missed at runtime to the next day without charging it twice", async () => {
    compareLeg.mockImplementation(async ({ toLandmarkId, departAt }) => ride(toLandmarkId === "bannerghatta_park" && departAt === "12:00" ? 700 : 20));
    const { itinerary } = await planFor(LIVE_REQUEST, { departAt: "12:00" });
    expect(itinerary.warnings.join(" ")).toContain(`Day 1 omitted ${ZOO} because it could not be scheduled before midnight.`);
    expect(itinerary.warnings.join(" ")).toMatch(new RegExp(`Moved ${ZOO.replace(/[()]/g, "\\$&")} to day 2`));
    expect(itinerary.items.filter((i) => i.title === ZOO)).toMatchObject([{ day: 2, timeSlot: "morning_peak" }]);
    const day2 = itinerary.items.filter((i) => i.day === 2);
    expect(day2.map((i) => i.order)).toEqual(day2.map((_, n) => n));
    expect(new Set(itinerary.items.map((i) => i.id)).size).toBe(itinerary.items.length);
    assertSchedule(itinerary, { bound: 12 * 60 });
  });

  it.each([
    ["template", null],
    ["model draft", { provider: "mock", data: { items: [
      { day: 1, order: 1, timeSlot: "evening_peak", title: "Indiranagar 12th Main café hop", placeLandmarkId: "indiranagar", kind: "food", note: null, estCostInr: 500 },
      { day: 1, order: 2, timeSlot: "night", title: "Russell Market & Shivajinagar street food", placeLandmarkId: "shivajinagar", kind: "food", note: null, estCostInr: 200 },
    ] } }],
  ])("keeps a same-place stop at the stay without a ride (%s)", async (_, draft) => {
    draftOnly(draft);
    const { itinerary } = await planFor("1 day in Bangalore from Indiranagar hostel, start at 5 pm", { originLandmarkId: "indiranagar", destinationLandmarkId: null, destinationText: null });
    expect(itinerary.legs.every((l) => l.fromLandmarkId !== l.toLandmarkId)).toBe(true);
    if (draft) {
      expect(itinerary.items.map((i) => i.placeLandmarkId)).toEqual(["indiranagar", "indiranagar", "shivajinagar", "indiranagar"]);
      expect(itinerary.legs[0]).toMatchObject({ fromLandmarkId: "indiranagar", departAt: "21:00" });
    }
    assertSchedule(itinerary, { bound: 17 * 60 });
  });

  it("honours 00:15 at the stay and at the airport", async () => {
    const stay = await planFor("1 day in Bangalore, start at 00:15");
    expect(stay.c.departAt).toBe("00:15");
    expect(stay.itinerary.items[0]).toMatchObject({ kind: "stay", timeSlot: "late_night" });
    assertSchedule(stay.itinerary, { bound: 15 });
    compareLeg.mockResolvedValueOnce(ride(89));
    const { itinerary } = await airportPlan("00:15");
    expect(itinerary.legs[0].departAt).toBe("00:15");
    expect(itinerary.items[1].note).toContain("Estimated arrival 01:44 on day 1.");
    assertSchedule(itinerary, { bound: 15 });
  });

  it("checks in across midnight after a late ordinary start and starts sightseeing on day 2", async () => {
    compareLeg.mockResolvedValueOnce(ride(89));
    const { itinerary } = await planFor("Whitefield to Indiranagar hostel, 2 days, start at 23:30");
    expect(itinerary.legs[0]).toMatchObject({ day: 1, fromLandmarkId: "whitefield", toLandmarkId: "indiranagar", departAt: "23:30" });
    const day1 = itinerary.items.filter((i) => i.day === 1);
    expect(day1.map((i) => i.kind)).toEqual(["transit", "stay"]);
    expect(day1[1].note).toContain("Estimated arrival 00:59 on day 2.");
    expect(itinerary.warnings).toContain("Day 1 starts at 23:30, so no sightseeing is planned that day.");
    expect(itinerary.legs[1]).toMatchObject({ day: 2, departAt: "09:30" });
    assertSchedule(itinerary, { bound: 23 * 60 + 30 });
  });

  it("keeps the 22:00 airport hero's previous-evening transfer and morning sightseeing", async () => {
    const { itinerary } = await planFor("Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye");
    expect(itinerary.legs[0]).toMatchObject({ day: 1, fromLandmarkId: "blr_airport", departAt: "22:00" });
    expect(itinerary.legs[1].departAt).toBe("09:30");
    expect(itinerary.warnings.join(" ")).not.toMatch(/starts at|left out|planned for day/);
    assertSchedule(itinerary, { bound: null, previousEvening: true });
  });

  it("keeps a timed A-to-B request a direct route, but plans sightseeing when interests are given", async () => {
    const direct = await planFor("Indiranagar to Cubbon Park at 5 pm");
    expect(direct.itinerary.legs).toMatchObject([{ fromLandmarkId: "indiranagar", toLandmarkId: "cubbon_park", departAt: "17:00" }]);
    const trip = await planFor("Indiranagar to Cubbon Park at 5 pm, history and food");
    expect(trip.itinerary.legs.length).toBeGreaterThan(1);
    assertSchedule(trip.itinerary, { bound: 17 * 60 });
  });
});
