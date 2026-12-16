import { describe, expect, it } from "vitest";
import type { City, Split } from "@/lib/schemas";
import { City as CityEnum } from "@/lib/schemas";
import { MATCH_DEFAULTS, parseMatchParams, savingRange, type MatchLookups } from "./params";
import { MATCH_COPY } from "./copy";
import { LOCALES } from "@/i18n/config";
import { getLandmark } from "@/lib/seed/load";

const BLR = new Set(["blr_airport", "indiranagar", "mg_road", "majestic"]);
const OTHER: Record<string, City> = { del_airport: "delhi", del_ndls: "delhi", bom_airport: "mumbai" };
const look: MatchLookups = {
  inBengaluru: (id) => BLR.has(id),
  cityOf: (id) => (BLR.has(id) ? "bengaluru" : OTHER[id]),
  isCity: (v): v is City => CityEnum.safeParse(v).success,
};

describe("parseMatchParams", () => {
  it("defaults to the Bengaluru demo leg when no params are given", () => {
    expect(parseMatchParams({}, look)).toEqual({ ok: true, initial: { ...MATCH_DEFAULTS } });
  });

  it("accepts a Bengaluru link from Move (no city) and an explicit bengaluru city", () => {
    const want = { ok: true, initial: { from: "majestic", to: "mg_road", at: "09:30" } };
    expect(parseMatchParams({ from: "majestic", to: "mg_road", at: "09:30" }, look)).toEqual(want);
    expect(parseMatchParams({ city: "bengaluru", from: "majestic", to: "mg_road", at: "09:30" }, look)).toEqual(want);
  });

  it("sends another city back to Move for that city, keeping the leg", () => {
    expect(parseMatchParams({ city: "delhi", from: "del_airport", to: "del_ndls", at: "22:00" }, look)).toEqual({
      ok: false,
      reason: "city",
      moveHref: "/move?city=delhi&from=del_airport&to=del_ndls&at=22%3A00",
    });
  });

  it("detects another city's landmark IDs even without a city param", () => {
    const r = parseMatchParams({ from: "del_airport", to: "del_ndls" }, look);
    expect(r).toMatchObject({ ok: false, reason: "city", moveHref: "/move?city=delhi&from=del_airport&to=del_ndls" });
  });

  it("never runs a Bengaluru match for a mixed-city leg", () => {
    expect(parseMatchParams({ from: "blr_airport", to: "bom_airport" }, look)).toMatchObject({ ok: false, reason: "city" });
  });

  it("treats malformed or unknown values as unavailable, not a silent default", () => {
    for (const p of [
      { from: "BLR AIRPORT" },
      { to: "nowhere_land" },
      { at: "25:00" },
      { at: "9pm" },
      { city: "atlantis" },
      { from: "" },
    ]) {
      expect(parseMatchParams(p, look)).toEqual({ ok: false, reason: "malformed", moveHref: "/move" });
    }
  });
});

const split = (o: Partial<Split>): Split => ({
  vehicle: "cab",
  riders: 4,
  totalFareMinInr: 700,
  totalFareMaxInr: 900,
  perHeadMinInr: 175,
  perHeadMaxInr: 225,
  bestSoloOptionLabel: "Airport bus",
  bestSoloInr: 300,
  cheaperThanSolo: true,
  ...o,
});

describe("savingRange", () => {
  it("is the matcher's solo estimate minus its own per-head range", () => {
    expect(savingRange(split({}))).toEqual({ minInr: 75, maxInr: 125 });
  });

  it("is null whenever the matcher does not say splitting is cheaper", () => {
    expect(savingRange(split({ cheaperThanSolo: false, bestSoloInr: 200 }))).toBeNull();
  });
});

describe("MATCH_COPY", () => {
  it("has every label in every UI language", () => {
    const keys = Object.keys(MATCH_COPY.en).sort();
    for (const l of LOCALES) {
      expect(Object.keys(MATCH_COPY[l]).sort()).toEqual(keys);
      for (const [key, v] of Object.entries(MATCH_COPY[l])) {
        const text = typeof v === "function" ? (v as (a: number, b: string) => string)(3, "₹100") : v;
        expect(text.length, `${l}.${key}`).toBeGreaterThan(0);
      }
    }
  });

  it("keeps the honesty label in English", () => {
    expect(MATCH_COPY.en.scopeTitle).toContain("Demo data — fictional");
    expect(MATCH_COPY.en.noContact).toContain("No real person is contacted");
    expect(MATCH_COPY.en.unavailableTitle).toBe("Match is only available in Bengaluru for now");
  });
});

describe("parseMatchParams with the real seed", () => {
  const real: MatchLookups = {
    inBengaluru: (id) => getLandmark("bengaluru", id) !== undefined,
    cityOf: (id) => CityEnum.options.find((c) => getLandmark(c, id) !== undefined),
    isCity: look.isCity,
  };
  it("runs the hero leg and refuses a Delhi leg from Move", () => {
    expect(parseMatchParams({ from: "blr_airport", to: "indiranagar", at: "22:00" }, real).ok).toBe(true);
    expect(parseMatchParams({ from: "del_airport", to: "del_ndls", at: "22:00" }, real)).toMatchObject({ ok: false, reason: "city" });
  });
});
