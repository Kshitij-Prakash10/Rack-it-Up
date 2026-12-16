import { describe, expect, it } from "vitest";
import { asksForSightseeing, extractTripIntent } from "./tripIntent";

describe("extractTripIntent", () => {
  it.each([
    ["Hyderabad to Varanasi, 2 days of sightseeing, budget 5000", "Hyderabad", "Varanasi"],
    ["Varanasi to Hyderabad, 2 days of sightseeing, budget 5000", "Varanasi", "Hyderabad"],
    ["Plan 2 days of sightseeing in Surat, budget ₹5,000 for one person, with culture and local food.", null, "Surat"],
    ["Surat to Pune, 2 days, budget 4000", "Surat", "Pune"],
    ["Plan a trip from Mumbai to Surat for 2 days", "Mumbai", "Surat"],
    ["Mumbai se Pune 2 din", "Mumbai", "Pune"],
    ["2 days in Mysore, history, budget 3000", null, "Mysore"],
    ["Kal Bangalore ghoomna hai, budget 3000", null, "Bangalore"],
    ["Varanasi trip from Hyderabad, 3 days", "Hyderabad", "Varanasi"],
  ])("%s", (text, originText, destinationText) => {
    expect(extractTripIntent(text)).toEqual({ originText, destinationText });
  });

  it.each([
    "Airport to Indiranagar hostel at 10 pm, cheapest safe option",
    "I land at Bangalore airport at 9:40 pm and need to get to Indiranagar",
    "Koramangala to Mysore Palace, 1 day",
    "Fort Kochi to Kashi Art Cafe, 1 day",
    "Gujarat Science City and the old city, 1 day",
    "Plan 1 day of sightseeing from Koramangala to Bannerghatta Biological Park, budget 2500",
    "Agra Cantt to Taj Mahal, 1 day, ₹2000",
  ])("leaves local place names alone: %s", (text) => {
    expect(extractTripIntent(text)).toEqual({ originText: null, destinationText: null });
  });

  it("does not report an origin without a destination", () => {
    expect(extractTripIntent("Mumbai to Bandra at 9 am")).toEqual({ originText: null, destinationText: null });
  });
});

describe("asksForSightseeing", () => {
  it.each(["1 day of sightseeing", "sight-seeing in Pune", "do din ghoomna hai"])("true for %s", (text) => {
    expect(asksForSightseeing(text)).toBe(true);
  });

  it.each(["Koramangala to Bannerghatta Biological Park", "Airport to Lalbagh Botanical Garden at 9 am"])("false for %s", (text) => {
    expect(asksForSightseeing(text)).toBe(false);
  });
});
