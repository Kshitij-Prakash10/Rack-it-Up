import { describe, expect, it } from "vitest";
import type { MatchUser, Profile } from "@/lib/schemas";
import { filterCandidates, passesHardFilters, type FilterInput, type Locate } from "./filters";
import { getProfiles } from "./profiles";
import { minutesApart } from "./time";

const base: Profile = {
  id: "t1", firstName: "Test", college: "Test College", city: "bengaluru", ageBand: "22-25", gender: "woman",
  sameGenderOnly: false, interests: ["food"], dailyBudgetInr: 1000, style: "budget",
  fromLandmarkId: "blr_airport", toLandmarkId: "indiranagar", departAt: "22:00", discoverable: true, isDemo: true,
};
const user = (u: Partial<MatchUser> = {}): MatchUser => ({
  ageBand: "22-25", gender: "woman", sameGenderOnly: false, interests: ["food"], dailyBudgetInr: 1000, style: null, ...u,
});
const req = (r: Partial<FilterInput> = {}): FilterInput => ({
  city: "bengaluru", fromLandmarkId: "blr_airport", toLandmarkId: "indiranagar", departAt: "22:00", windowMinutes: 20, user: user(), ...r,
});

describe("time window", () => {
  it("wraps around midnight", () => {
    expect(minutesApart("23:50", "00:05")).toBe(15);
    expect(minutesApart("00:00", "23:59")).toBe(1);
    expect(minutesApart("12:00", "00:00")).toBe(720);
  });
  it("matches across midnight within the window", () => {
    const r = req({ departAt: "23:55" });
    expect(passesHardFilters(r, { ...base, departAt: "00:10" })).toBe(true);
    expect(passesHardFilters(r, { ...base, departAt: "00:20" })).toBe(false);
    expect(passesHardFilters(req({ departAt: "00:05" }), { ...base, departAt: "23:50" })).toBe(true);
  });
  it("respects windowMinutes boundaries", () => {
    expect(passesHardFilters(req(), { ...base, departAt: "22:20" })).toBe(true);
    expect(passesHardFilters(req(), { ...base, departAt: "22:21" })).toBe(false);
    expect(passesHardFilters(req({ windowMinutes: 60 }), { ...base, departAt: "22:45" })).toBe(true);
  });
});

describe("hard filters", () => {
  it("rejects other cities, non-discoverable profiles and different legs", () => {
    expect(passesHardFilters(req(), { ...base, city: "delhi" })).toBe(false);
    expect(passesHardFilters(req(), { ...base, discoverable: false })).toBe(false);
    expect(passesHardFilters(req(), { ...base, toLandmarkId: "mg_road" })).toBe(false);
  });

  it("accepts endpoints within 2 km via the landmark lookup", () => {
    const pts: Record<string, { lat: number; lon: number }> = {
      blr_airport: { lat: 13.1986, lon: 77.7066 },
      indiranagar: { lat: 12.9719, lon: 77.6412 },
      near_indiranagar: { lat: 12.9800, lon: 77.6412 }, // ~0.9 km
      far_away: { lat: 12.9, lon: 77.5 },
    };
    const locate: Locate = (id) => pts[id];
    expect(passesHardFilters(req(), { ...base, toLandmarkId: "near_indiranagar" }, locate)).toBe(true);
    expect(passesHardFilters(req(), { ...base, toLandmarkId: "far_away" }, locate)).toBe(false);
    expect(passesHardFilters(req(), { ...base, toLandmarkId: "unknown_id" }, locate)).toBe(false);
  });

  it("women-only never returns a non-woman (ARCHITECTURE §4.5 #10)", () => {
    const r = req({ user: user({ sameGenderOnly: true }) });
    const pool: Profile[] = (["woman", "man", "nonbinary"] as const).flatMap((gender, i) => [
      { ...base, id: `g${i}a`, gender },
      { ...base, id: `g${i}b`, gender, sameGenderOnly: true },
    ]);
    const out = filterCandidates(r, [...pool, ...getProfiles("bengaluru")]);
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((p) => p.gender === "woman")).toBe(true);
  });

  it("honours the candidate's sameGenderOnly symmetrically", () => {
    const womanOnly = { ...base, sameGenderOnly: true };
    expect(passesHardFilters(req({ user: user({ gender: "man" }) }), womanOnly)).toBe(false);
    expect(passesHardFilters(req({ user: user({ gender: "woman" }) }), womanOnly)).toBe(true);
  });

  it("never returns under-18 profiles even if one slips into the data", () => {
    const minor = { ...base, id: "minor", ageBand: "16-17" } as unknown as Profile;
    expect(passesHardFilters(req(), minor)).toBe(false);
    expect(filterCandidates(req(), [minor, base]).map((p) => p.id)).toEqual(["t1"]);
  });
});
