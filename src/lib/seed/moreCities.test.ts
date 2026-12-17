import { beforeEach, describe, expect, it, vi } from "vitest";
import { TransportRequest } from "@/lib/schemas";
import { cityIn } from "./cities";
import { getLandmarks, getPlaces, matchLandmark, resolveLandmark } from "./load";

const generateStructured = vi.fn();
vi.mock("@/lib/ai/client", () => ({ generateStructured: (...a: unknown[]) => generateStructured(...a) }));

const { parseRequest, tripCity } = await import("@/features/planner/parse");
const { compareLeg, fareFor } = await import("@/features/transport");

describe("Indore, Visakhapatnam, Srinagar and Leh", () => {
  beforeEach(() => generateStructured.mockReset().mockResolvedValue(null));

  it.each([
    ["2 days in Indore, budget 4000", "indore"],
    ["Vizag 2 days, RK Beach and Kailasagiri", "visakhapatnam"],
    ["Srinagar 3 din, houseboat stay, ₹8000", "srinagar"],
    ["Leh 3 days, monasteries, budget 6000", "leh"],
  ])("plans %s in %s without an AI key", async (text, city) => {
    const { constraints } = await parseRequest({ text, city: null });
    expect(constraints.city).toBe(city);
  });

  it("knows the cities by their common names", () => {
    expect(cityIn("trip to vizag")).toBe("visakhapatnam");
    expect(cityIn("Vishakhapatnam beaches")).toBe("visakhapatnam");
    expect(cityIn("Leh in June")).toBe("leh");
  });

  it("uses the Bhogapuram airport, where Visakhapatnam's flights moved in Aug 2026", () => {
    const airport = resolveLandmark("visakhapatnam", "airport")!;
    expect(airport.id).toBe("vtz_airport");
    expect(airport.lat).toBeGreaterThan(17.9);
  });

  it("prices autos from the reported meter rates", () => {
    expect(fareFor("indore", "auto", 1.5, "12:00").minInr).toBe(27);
    expect(fareFor("indore", "auto", 5.5, "12:00").minInr).toBe(99);
    expect(fareFor("indore", "auto", 5.5, "23:30").minInr).toBe(119);
    expect(fareFor("visakhapatnam", "auto", 3.5, "12:00").minInr).toBe(50);
  });

  it("offers no auto in Leh, and a taxi to the airport", async () => {
    const r = await compareLeg(TransportRequest.parse({ city: "leh", fromLandmarkId: "ixl_main_bazaar", toLandmarkId: "ixl_airport", departAt: "10:00" }));
    expect(r.options.some((o) => o.modes.includes("auto"))).toBe(false);
    expect(r.options.some((o) => o.modes.includes("cab") && !o.excluded)).toBe(true);
  });

  it("has a stay and something to do in every slot of the day", () => {
    for (const city of ["indore", "visakhapatnam", "srinagar", "leh"] as const) {
      const places = getPlaces(city);
      expect(places.some((p) => p.kind === "stay"), city).toBe(true);
      expect(places.filter((p) => p.kind !== "stay").length, city).toBeGreaterThanOrEqual(9);
      for (const l of getLandmarks(city)) expect(l.metroStation, l.id).toBeNull();
    }
  });
});

describe("a landmark named in one city and only echoed in another", () => {
  it("rates an exact name above a phrase inside the text and above a near spelling", () => {
    expect(matchLandmark("leh", "Shanti Stupa")?.strength).toBe(3);
    expect(matchLandmark("leh", "Dhauli Shanti Stupa")?.strength).toBe(2);
    expect(matchLandmark("visakhapatnam", "Rock Beach")?.strength).toBe(1);
    expect(matchLandmark("leh", "eiffel tower")).toBeNull();
  });

  it.each([
    ["Dhauli Shanti Stupa", "bhubaneswar"],
    ["Shanti Stupa", "leh"],
    ["Rock Beach", "puducherry"],
    ["RK Beach", "visakhapatnam"],
    ["Swargate Bus Stand", "pune"],
    ["Lal Chowk", "srinagar"],
    ["Kailasagiri", "visakhapatnam"],
    ["Thiksey Monastery", "leh"],
    ["Rajwada Palace", "indore"],
  ])("plans %s in %s", (place, city) => {
    expect(tripCity("bengaluru", null, place)).toBe(city);
  });

  it("still stays put when two cities match equally well", () => {
    expect(tripCity("bengaluru", null, "Ram Bagh")).toBe("bengaluru");
  });
});
