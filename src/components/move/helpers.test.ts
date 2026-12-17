import { describe, expect, it } from "vitest";
import { MOVE_DEFAULTS, nextCityPair, parseMoveParams } from "./params";
import { publisherNames, routingAwareFareBadge } from "./labels";

describe("parseMoveParams", () => {
  it("reads the Plan Compare link params", () => {
    expect(parseMoveParams({ from: "majestic", to: "mg_road", at: "09:30", party: "6", pref: "cheapest", safety: "standard" })).toEqual({
      city: "bengaluru",
      toCity: "bengaluru",
      cityInvalid: false,
      from: "majestic",
      to: "mg_road",
      at: "09:30",
      partySize: 6,
      preference: "cheapest",
      safety: "standard",
    });
  });

  it("preserves local links and reads independent intercity city selections", () => {
    expect(parseMoveParams({ city: "agra" })).toMatchObject({ city: "agra", toCity: "agra" });
    expect(parseMoveParams({ fromCity: "mysuru", toCity: "bengaluru" }))
      .toMatchObject({ city: "mysuru", toCity: "bengaluru", cityInvalid: false });
    expect(parseMoveParams({ fromCity: "mysuru", toCity: "unknown" }))
      .toMatchObject({ city: "mysuru", toCity: "mysuru", cityInvalid: true });
  });

  it("moves both cities when the origin changes on a same-city trip", () => {
    expect(nextCityPair("bengaluru", "bengaluru", { from: "pune" })).toEqual(["pune", "pune"]);
    expect(nextCityPair("bengaluru", "mysuru", { from: "chennai" })).toEqual(["chennai", "mysuru"]);
    expect(nextCityPair("bengaluru", "bengaluru", { to: "mysuru" })).toEqual(["bengaluru", "mysuru"]);
  });

  it("falls back to defaults for missing or bad values", () => {
    expect(parseMoveParams({})).toEqual(MOVE_DEFAULTS);
    expect(parseMoveParams({ from: "../x", to: "A B", at: "25:00", party: "7", pref: "safe", safety: "max" })).toEqual(MOVE_DEFAULTS);
    expect(parseMoveParams({ party: "0" }).partySize).toBe(1);
    expect(parseMoveParams({ party: "2.5" }).partySize).toBe(1);
    expect(parseMoveParams({ party: "-3" }).partySize).toBe(1);
    expect(parseMoveParams({ pref: "safest" }).preference).toBe("safest");
    expect(parseMoveParams({ city: "varanasi" }).city).toBe("varanasi");
    expect(parseMoveParams({ city: "atlantis" }).city).toBe("bengaluru");
    expect(parseMoveParams({ from: "../x" }).from).toBeNull();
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
