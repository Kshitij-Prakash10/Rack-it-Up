import { describe, expect, it } from "vitest";
import {
  clearTravelPrefs,
  EMPTY_TRAVEL_PREFS,
  moveHrefFor,
  parseTravelPrefs,
  pickDefaultLeg,
  readTravelPrefs,
  TRAVEL_PREFS_KEY,
  writeTravelPrefs,
} from "./storage";

/** In-memory stand-in for localStorage. */
function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

const throwing = {
  getItem: () => {
    throw new Error("SecurityError");
  },
  setItem: () => {
    throw new Error("QuotaExceededError");
  },
  removeItem: () => {
    throw new Error("SecurityError");
  },
};

describe("travel preferences storage", () => {
  it("round-trips a valid value", () => {
    const s = fakeStorage();
    expect(writeTravelPrefs({ homeCity: "mysuru", nightSafety: "high" }, s)).toBe(true);
    expect(JSON.parse(s.data.get(TRAVEL_PREFS_KEY)!)).toEqual({ homeCity: "mysuru", nightSafety: "high" });
    expect(readTravelPrefs(s)).toEqual({ homeCity: "mysuru", nightSafety: "high" });
  });

  it("returns no defaults when storage is missing or empty", () => {
    expect(readTravelPrefs(null)).toEqual(EMPTY_TRAVEL_PREFS);
    expect(readTravelPrefs(fakeStorage())).toEqual(EMPTY_TRAVEL_PREFS);
    expect(writeTravelPrefs({ homeCity: "goa", nightSafety: null }, null)).toBe(false);
  });

  it("survives storage that throws", () => {
    expect(readTravelPrefs(throwing)).toEqual(EMPTY_TRAVEL_PREFS);
    expect(writeTravelPrefs({ homeCity: "goa", nightSafety: null }, throwing)).toBe(false);
    expect(clearTravelPrefs(throwing)).toBe(false);
  });

  it.each(["{not json", "null", "42", '"bengaluru"', "[]", "{}"])("treats corrupted value %s as no defaults", (raw) => {
    expect(readTravelPrefs(fakeStorage({ [TRAVEL_PREFS_KEY]: raw }))).toEqual(EMPTY_TRAVEL_PREFS);
  });

  it("validates each field against the enums and keeps the valid one", () => {
    expect(parseTravelPrefs(JSON.stringify({ homeCity: "atlantis", nightSafety: "high" }))).toEqual({ homeCity: null, nightSafety: "high" });
    expect(parseTravelPrefs(JSON.stringify({ homeCity: "Bengaluru", nightSafety: "max" }))).toEqual({ homeCity: null, nightSafety: null });
    expect(parseTravelPrefs(JSON.stringify({ homeCity: "kochi", nightSafety: 1, extra: "x" }))).toEqual({ homeCity: "kochi", nightSafety: null });
  });

  it("never writes an invalid city", () => {
    const s = fakeStorage();
    // Simulates a caller bypassing the types.
    writeTravelPrefs({ homeCity: "nowhere" as never, nightSafety: "standard" }, s);
    expect(JSON.parse(s.data.get(TRAVEL_PREFS_KEY)!)).toEqual({ homeCity: null, nightSafety: "standard" });
  });

  it("clear removes the key, and saving all-null clears too", () => {
    const s = fakeStorage({ [TRAVEL_PREFS_KEY]: JSON.stringify({ homeCity: "pune", nightSafety: "high" }) });
    expect(clearTravelPrefs(s)).toBe(true);
    expect(s.data.has(TRAVEL_PREFS_KEY)).toBe(false);
    s.data.set(TRAVEL_PREFS_KEY, "x");
    writeTravelPrefs({ homeCity: null, nightSafety: null }, s);
    expect(s.data.has(TRAVEL_PREFS_KEY)).toBe(false);
  });
});

describe("pickDefaultLeg", () => {
  it("prefers airport to hostel area, then station, then first", () => {
    expect(pickDefaultLeg([{ id: "a", kind: "area" }, { id: "h", kind: "hostel_area" }, { id: "x", kind: "airport" }])).toEqual({ from: "x", to: "h" });
    expect(pickDefaultLeg([{ id: "a", kind: "area" }, { id: "s", kind: "station" }])).toEqual({ from: "s", to: "a" });
    expect(pickDefaultLeg([{ id: "a", kind: "area" }])).toBeNull();
    expect(pickDefaultLeg([])).toBeNull();
  });
});

describe("moveHrefFor", () => {
  const legs = { goa: { from: "goa_airport", to: "anjuna" } };
  it("builds a Move link from the saved defaults", () => {
    expect(moveHrefFor({ homeCity: "goa", nightSafety: "standard" }, legs)).toBe("/move?city=goa&from=goa_airport&to=anjuna&safety=standard");
    expect(moveHrefFor(EMPTY_TRAVEL_PREFS, legs)).toBe("/move");
  });
  it("leaves out a city with no known leg", () => {
    expect(moveHrefFor({ homeCity: "delhi", nightSafety: "high" }, legs)).toBe("/move?safety=high");
  });
});
