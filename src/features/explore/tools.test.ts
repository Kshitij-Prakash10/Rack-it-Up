import { describe, expect, it } from "vitest";
import { getAtlas } from "./atlas";
import { packingList } from "./packing";
import { passportBadges } from "./passport";
import { currentMonthIST, inSeason, monthsFromBestTime } from "./seasons";

const states = getAtlas().states;

describe("seasons", () => {
  it("parses ranges, wrap-around, multiple windows and notes", () => {
    expect(monthsFromBestTime("Oct–Mar")).toEqual([0, 1, 2, 9, 10, 11]);
    expect(monthsFromBestTime("Mar–Jun, Sep–Nov")).toEqual([2, 3, 4, 5, 8, 9, 10]);
    expect(monthsFromBestTime("Mar–Oct (snow: Dec–Feb)")).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
    expect(monthsFromBestTime("May-Sep")).toEqual([4, 5, 6, 7, 8]);
    expect(monthsFromBestTime("June")).toEqual([5]);
    expect(monthsFromBestTime("whenever")).toEqual([]);
  });
  it("gives every state at least one month, and a sensible December", () => {
    for (const s of states) expect(monthsFromBestTime(s.bestTime).length, s.id).toBeGreaterThan(0);
    const dec = inSeason(states, 11).map((s) => s.id);
    expect(dec).toContain("goa");
    expect(dec).not.toContain("ladakh");
    expect(inSeason(states, 6).map((s) => s.id)).toContain("ladakh");
  });
  it("uses Indian time for the month", () => {
    expect(currentMonthIST(new Date("2026-12-31T19:00:00Z"))).toBe(0); // 00:30 IST on 1 Jan
    expect(currentMonthIST(new Date("2026-12-31T18:00:00Z"))).toBe(11);
  });
});

describe("packing list", () => {
  const base = { stateId: "karnataka", region: "south" as const, month: 0, days: 3, tip: null, activities: [] };
  it("always has the essentials and scales clothes with days", () => {
    const ids = packingList(base).map((i) => i.id);
    expect(ids).toEqual(expect.arrayContaining(["id", "phone", "meds", "tops", "shoes"]));
    expect(packingList(base).find((i) => i.id === "tops")!.label).toContain("× 3");
    expect(packingList({ ...base, days: 20 }).find((i) => i.id === "tops")!.label).toContain("× 7");
    expect(packingList({ ...base, days: 6 }).map((i) => i.id)).toContain("laundry");
  });
  it("adapts to monsoon, cold, altitude, permits and activities", () => {
    expect(packingList({ ...base, month: 7 }).map((i) => i.id)).toContain("rain");
    const leh = packingList({ ...base, stateId: "ladakh", region: "north", month: 6, tip: "some border areas need permits" }).map((i) => i.id);
    expect(leh).toEqual(expect.arrayContaining(["thermals", "altitude", "permit", "sunscreen"]));
    expect(leh).not.toContain("rain");
    expect(packingList({ ...base, stateId: "delhi", region: "north", month: 0 }).map((i) => i.id)).toContain("thermals");
    const beachTemple = packingList({ ...base, activities: ["beach", "temples"] }).map((i) => i.id);
    expect(beachTemple).toEqual(expect.arrayContaining(["swim", "modest", "scarf"]));
  });
  it("never repeats an item", () => {
    const all = packingList({ ...base, stateId: "sikkim", region: "northeast", month: 6, days: 9, tip: "permits", activities: ["city", "temples", "beach", "trek", "snow", "wildlife"] });
    expect(new Set(all.map((i) => i.id)).size).toBe(all.length);
  });
});

describe("passport badges", () => {
  it("counts progress and ignores unknown ids", () => {
    const none = passportBadges(states, ["atlantis"]);
    expect(none.every((b) => !b.earned)).toBe(true);
    const some = passportBadges(states, ["goa", "odisha", "delhi", "kerala", "ladakh"]);
    const by = Object.fromEntries(some.map((b) => [b.id, b]));
    expect(by.first.earned && by.five.earned && by.coasts.earned).toBe(true);
    expect(by.ten).toMatchObject({ have: 5, need: 10, earned: false });
    expect(by.uts).toMatchObject({ have: 2, need: 8 });
  });
  it("awards everything when all states are visited", () => {
    expect(passportBadges(states, states.map((s) => s.id)).every((b) => b.earned)).toBe(true);
  });
});
