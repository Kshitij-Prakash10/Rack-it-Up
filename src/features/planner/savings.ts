import type { Itinerary, Leg } from "@/lib/schemas";
import type { AlternativesFn } from "./rebudget";

/**
 * Trip savings against an all-cab baseline: what the planned rides cost
 * versus taking an app cab for every ride, priced by the same offline scorer
 * the plan used (cab fares at the middle of their estimated band, like leg
 * costs). Pure apart from the injected alternatives function.
 */
export interface TripSavings {
  rides: number;
  /** rides we could price both ways; the rest are left out of every total */
  pricedRides: number;
  yourInr: number;
  allCabInr: number;
  savedInr: number;
  yourCo2g: number;
  allCabCo2g: number;
  savedCo2g: number;
}

export function planSavings(legs: Leg[], ctx: { city: Itinerary["city"]; partySize: number }, alternatives: AlternativesFn): TripSavings {
  let yourInr = 0;
  let allCabInr = 0;
  let yourCo2g = 0;
  let allCabCo2g = 0;
  let pricedRides = 0;
  for (const leg of legs) {
    const alts = alternatives(leg, ctx);
    const chosen = alts.find((a) => a.optionId === leg.chosenOptionId);
    const cab = alts.find((a) => a.optionId === "cab");
    if (!chosen || !cab) continue;
    pricedRides++;
    yourInr += chosen.costInr;
    allCabInr += cab.costInr;
    yourCo2g += chosen.co2g;
    allCabCo2g += cab.co2g;
  }
  yourInr = Math.round(yourInr);
  allCabInr = Math.round(allCabInr);
  yourCo2g = Math.round(yourCo2g);
  allCabCo2g = Math.round(allCabCo2g);
  return {
    rides: legs.length,
    pricedRides,
    yourInr,
    allCabInr,
    savedInr: allCabInr - yourInr,
    yourCo2g,
    allCabCo2g,
    savedCo2g: allCabCo2g - yourCo2g,
  };
}
