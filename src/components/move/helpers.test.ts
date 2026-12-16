import { describe, expect, it } from "vitest";
import { MOVE_DEFAULTS, parseMoveParams } from "./params";
import { publisherNames, routingAwareFareBadge } from "./labels";

describe("parseMoveParams", () => {
  it("reads the Plan Compare link params", () => {
    expect(parseMoveParams({ from: "majestic", to: "mg_road", at: "09:30", party: "6", pref: "cheapest", safety: "standard" })).toEqual({
      city: "bengaluru",
      from: "majestic",
      to: "mg_road",
      at: "09:30",
      partySize: 6,
      preference: "cheapest",
      safety: "standard",
    });
  });

  it("falls back to defaults for missing or bad values", () => {
    expect(parseMoveParams({})).toEqual(MOVE_DEFAULTS);
    expect(parseMoveParams({ from: "../x", to: "A B", at: "25:00", party: "7", pref: "safe", safety: "max" })).toEqual(MOVE_DEFAULTS);
    expect(parseMoveParams({ party: "0" }).partySize).toBe(1);
    expect(parseMoveParams({ party: "2.5" }).partySize).toBe(1);
    expect(parseMoveParams({ party: "-3" }).partySize).toBe(1);
    expect(parseMoveParams({ pref: "safest" }).preference).toBe("safest");
  });

  it("picks the city from the link or infers it from the landmark", () => {
    const cityOf = (id: string) => (id.startsWith("del_") ? "delhi" : id.startsWith("jai_") ? "jaipur" : id === "majestic" ? "bengaluru" : null);
    expect(parseMoveParams({ from: "del_airport", to: "del_red_fort" }, cityOf)).toMatchObject({ city: "delhi", from: "del_airport", to: "del_red_fort" });
    expect(parseMoveParams({ city: "jaipur" }, cityOf)).toMatchObject({ city: "jaipur", from: "jai_airport", to: "jai_hawa_mahal" });
    // Endpoints from another city fall back to the chosen city's default leg.
    expect(parseMoveParams({ city: "jaipur", from: "majestic", to: "del_airport" }, cityOf)).toMatchObject({ city: "jaipur", from: "jai_airport" });
    expect(parseMoveParams({ city: "atlantis" }).city).toBe("bengaluru");
  });
});

describe("routingAwareFareBadge", () => {
  it("marks tariff fares on straight-line distance as estimated distance", () => {
    expect(routingAwareFareBadge({ costEstimated: false, costMaxInr: 131 }, "haversine")).toBe("tariff-est-distance");
    expect(routingAwareFareBadge({ costEstimated: false, costMaxInr: 131 }, "osrm")).toBe("tariff");
    expect(routingAwareFareBadge({ costEstimated: true, costMaxInr: 600 }, "osrm")).toBe("est");
    expect(routingAwareFareBadge({ costEstimated: false, costMaxInr: 0 }, "haversine")).toBe("none");
  });
});

describe("publisherNames", () => {
  it("maps source IDs to unique publisher names and keeps unknown IDs", () => {
    const map = { a: { publisher: "ThePrint", title: "x" }, b: { publisher: "ThePrint", title: "y" }, c: { publisher: "Deccan Herald", title: "z" } };
    expect(publisherNames(["a", "b", "c", "zz"], map)).toEqual(["ThePrint", "Deccan Herald", "zz"]);
  });
});
