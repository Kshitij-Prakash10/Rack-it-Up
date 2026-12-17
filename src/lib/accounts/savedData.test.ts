import { describe, expect, it } from "vitest";
import { addTrip, cleanSaved, EMPTY, MAX_TRIPS, mergeSaved, SaveRequest, type SavedTrip } from "./savedData";

const trip = (q: string, savedAt: number): SavedTrip => ({ hash: `q=${q}`, city: "goa", days: 2, totalInr: 3000, savedAt });

describe("saved account data", () => {
  it("keeps guest saves on first sign-in without losing the account's", () => {
    const account = { ...EMPTY, trips: [trip("goa", 2)], bucket: ["kerala/kochi"], home: "goa/panaji" };
    const device = { ...EMPTY, trips: [trip("delhi", 3), trip("goa", 1)], bucket: ["goa/panaji", "kerala/kochi"], home: "delhi", packing: { checked: ["id"], config: {} } };
    const merged = mergeSaved(account, device);
    expect(merged.trips.map((t) => [t.hash, t.savedAt])).toEqual([["q=delhi", 3], ["q=goa", 2]]);
    expect(merged.bucket).toEqual(["kerala/kochi", "goa/panaji"]);
    expect(merged.home).toBe("goa/panaji");
    expect(merged.packing?.checked).toEqual(["id"]);
  });

  it("saves a trip once, newest first, up to the limit", () => {
    let trips: SavedTrip[] = [];
    for (let i = 0; i < MAX_TRIPS + 5; i++) trips = addTrip(trips, trip(String(i), i));
    trips = addTrip(trips, trip("10", 99));
    expect(trips).toHaveLength(MAX_TRIPS);
    expect(trips[0].hash).toBe("q=10");
    expect(trips.filter((t) => t.hash === "q=10")).toHaveLength(1);
  });

  it("refuses unknown keys, oversized lists and links that aren't a trip", () => {
    expect(SaveRequest.safeParse({ key: "quizBest", value: 1 }).success).toBe(false);
    expect(SaveRequest.safeParse({ key: "bucket", value: Array(41).fill("x") }).success).toBe(false);
    expect(SaveRequest.safeParse({ key: "trips", value: [{ ...trip("a", 1), hash: "javascript:alert(1)" }] }).success).toBe(false);
    expect(SaveRequest.safeParse({ key: "trips", value: [trip("a", 1)] }).success).toBe(true);
  });

  it("replaces malformed stored values with empty ones", () => {
    expect(cleanSaved({ trips: "oops", bucket: ["a"] })).toEqual({ ...EMPTY, bucket: ["a"] });
  });
});
