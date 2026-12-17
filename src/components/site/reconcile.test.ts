import { describe, expect, it } from "vitest";
import { SYNCED } from "./SessionProvider";
import { reconcile } from "./reconcile";

const trips = SYNCED.find((k) => k.remote === "trips")!;
const bucket = SYNCED.find((k) => k.remote === "bucket")!;
const trip = (id: string, savedAt: number) => ({ id, q: `trip ${id}`, city: "goa", days: 2, totalInr: 3000, budgetInr: null, savedAt });

describe("account sync", () => {
  it("adds what a guest saved on the first sign-in, newest trip first", () => {
    expect(reconcile(trips, [trip("a", 1)], [trip("b", 2)], { firstSignIn: true, unsent: false })).toEqual([trip("b", 2), trip("a", 1)]);
    expect(reconcile(bucket, ["goa/panaji"], ["kerala/kochi", "goa/panaji"], { firstSignIn: true, unsent: false })).toEqual(["goa/panaji", "kerala/kochi"]);
  });

  it("keeps a trip deleted on another device deleted", () => {
    expect(reconcile(trips, [], [trip("a", 1)], { firstSignIn: false, unsent: false })).toEqual([]);
  });

  it("keeps a change made here that the account hasn't received", () => {
    expect(reconcile(trips, [trip("a", 1)], [], { firstSignIn: false, unsent: true })).toEqual([]);
  });

  it("uses the empty value when the account holds nothing or something malformed", () => {
    expect(reconcile(bucket, undefined, ["goa/panaji"], { firstSignIn: false, unsent: false })).toEqual([]);
    expect(reconcile(bucket, "oops", ["goa/panaji"], { firstSignIn: true, unsent: false })).toEqual(["goa/panaji"]);
  });
});
