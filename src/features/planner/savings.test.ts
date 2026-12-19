import { describe, expect, it } from "vitest";
import type { Leg } from "@/lib/schemas";
import { defaultAlternatives } from "./alternatives";
import type { AlternativesFn, LegAlternative } from "./rebudget";
import { planSavings } from "./savings";

const leg = (over: Partial<Leg> = {}): Leg => ({
  id: "l1", day: 1, fromLandmarkId: "blr_airport", toLandmarkId: "indiranagar", departAt: "22:00",
  chosenMode: "bus", chosenOptionId: "airport_bus", chosenLabel: "Airport bus", costInr: 0, minutes: 0, co2g: 0, ...over,
});
const alt = (optionId: string, costInr: number, co2g: number): LegAlternative => ({
  optionId, label: optionId, mode: optionId === "cab" ? "cab" : "metro", costInr, minutes: 30, co2g, maxWalkM: 0, hasBus: false, excluded: false,
});

describe("planSavings", () => {
  it("sums the chosen rides against a cab for every ride", () => {
    const fake: AlternativesFn = (l) => (l.id === "a" ? [alt("metro", 60, 200), alt("cab", 400, 3000)] : [alt("cab", 250, 1800)]);
    const s = planSavings([leg({ id: "a", chosenOptionId: "metro" }), leg({ id: "b", chosenOptionId: "cab" })], { city: "bengaluru", partySize: 2 }, fake);
    expect(s).toEqual({ rides: 2, pricedRides: 2, yourInr: 310, allCabInr: 650, savedInr: 340, yourCo2g: 2000, allCabCo2g: 4800, savedCo2g: 2800 });
  });

  it("leaves out rides it cannot price both ways", () => {
    const fake: AlternativesFn = (l) => (l.id === "a" ? [alt("metro", 60, 200)] : [alt("metro", 40, 100), alt("cab", 300, 2000)]);
    const s = planSavings([leg({ id: "a", chosenOptionId: "metro" }), leg({ id: "b", chosenOptionId: "metro" })], { city: "bengaluru", partySize: 1 }, fake);
    expect(s.pricedRides).toBe(1);
    expect(s.savedInr).toBe(260);
  });

  it("prices the hero airport ride with the real scorer", () => {
    const s = planSavings([leg()], { city: "bengaluru", partySize: 1 }, defaultAlternatives);
    expect(s.pricedRides).toBe(1);
    expect(s.allCabInr).toBeGreaterThan(s.yourInr);
    expect(s.savedCo2g).toBeGreaterThan(0);
  });
});
