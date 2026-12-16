import { describe, expect, it } from "vitest";
import { Constraints } from "@/lib/schemas";
import { fallbackParse, parseBudget, parseCity, parseDays, parseRoute, parseTime } from "./fallback";

describe("fallbackParse — hero prompts", () => {
  it("Priya (Plan): Hinglish trip request", () => {
    const c = fallbackParse("Kal Bangalore ghoomna hai, budget 3000, raat ko safe travel chahiye");
    expect(Constraints.safeParse(c).success).toBe(true);
    expect(c.city).toBe("bengaluru");
    expect(c.days).toBe(2); // "kal" = start tomorrow; default trip length 2 days (Priya story)
    expect(c.budgetInr).toBe(3000);
    expect(c.safety).toBe("high");
    expect(c.language).toBe("hinglish");
    expect(c.timeSlot).toBe("night");
    expect(c.departAt).toBeNull();
    expect(c.originText).toBeNull();
    expect(c.partySize).toBe(1);
  });

  it("Move: airport → Indiranagar at 10 pm, cheapest safe", () => {
    const c = fallbackParse("Airport to Indiranagar hostel at 10 pm, cheapest safe option");
    expect(Constraints.safeParse(c).success).toBe(true);
    expect(c.originText).toBe("airport");
    expect(c.destinationText).toBe("indiranagar hostel");
    expect(c.departAt).toBe("22:00");
    expect(c.timeSlot).toBe("night");
    expect(c.preference).toBe("cheapest");
    expect(c.safety).toBe("high");
    expect(c.language).toBe("en");
    expect(c.days).toBe(1);
    expect(c.budgetInr).toBeNull();
  });

  it("Match: women-only companions on the same leg", () => {
    const c = fallbackParse("Need a women only travel buddy from airport to indiranagar at 22:00");
    expect(c.womenOnlyCompanions).toBe(true);
    expect(c.originText).toBe("airport");
    expect(c.destinationText).toBe("indiranagar");
    expect(c.departAt).toBe("22:00");
  });
});

describe("fallback pieces", () => {
  it("days", () => {
    expect(parseDays("3 days in bangalore")).toBe(3);
    expect(parseDays("2 din ka trip")).toBe(2);
    expect(parseDays("do din ghoomna hai")).toBe(2);
    expect(parseDays("this weekend")).toBe(2);
    expect(parseDays("2 nights")).toBe(3);
    expect(parseDays("kal ghoomna hai")).toBeNull();
  });

  it("budget", () => {
    expect(parseBudget("budget 3000")).toBe(3000);
    expect(parseBudget("rs 3k")).toBe(3000);
    expect(fallbackParse("₹3k mein").budgetInr).toBe(3000);
    expect(parseBudget("3000 rs only")).toBe(3000);
    expect(parseBudget("3k")).toBe(3000);
    expect(parseBudget("under 1500")).toBe(1500);
    expect(parseBudget("2.5k rupees")).toBe(2500);
    expect(parseBudget("at 10 pm for 3 days")).toBeNull();
    expect(fallbackParse("3,000 rs ka budget").budgetInr).toBe(3000);
    expect(fallbackParse("₹1,800 max").budgetInr).toBe(1800);
    expect(fallbackParse("2000 mein").budgetInr).toBe(2000);
    expect(fallbackParse("3 friends, 3k each")).toMatchObject({ budgetInr: 12000, partySize: 4 });
    expect(fallbackParse("बजट 3000, रात को सुरक्षित यात्रा")).toMatchObject({ budgetInr: 3000, safety: "high", language: "hi" });
    expect(fallbackParse("बजट ३,०००").budgetInr).toBe(3000);
  });

  it("requires explicit women-only context", () => {
    expect(fallbackParse("hum 3 ladkiyan weekend pe jayenge").womenOnlyCompanions).toBe(false);
    expect(fallbackParse("I'm a girl and need a ride").womenOnlyCompanions).toBe(false);
    expect(fallbackParse("I prefer riding with women").womenOnlyCompanions).toBe(true);
    expect(fallbackParse("sirf ladkiyan, please").womenOnlyCompanions).toBe(true);
  });

  it("time", () => {
    expect(parseTime("at 10 pm").departAt).toBe("22:00");
    expect(parseTime("22:00 ko").departAt).toBe("22:00");
    expect(parseTime("9:30 am").departAt).toBe("09:30");
    expect(parseTime("raat 10 baje").departAt).toBe("22:00");
    expect(parseTime("subah 8 baje").departAt).toBe("08:00");
    expect(parseTime("subah nikalna hai")).toEqual({ departAt: null, timeSlot: "morning_peak" });
    expect(parseTime("raat ko")).toEqual({ departAt: null, timeSlot: "night" });
    expect(parseTime("budget 3000").departAt).toBeNull();
  });

  it("city: a directional phrase beats the longest city name", () => {
    expect(parseCity("2 days of sightseeing in pune, coming from hyderabad", null)).toBe("pune");
    expect(parseCity("hyderabad to varanasi, 2 days", null)).toBe("varanasi");
    expect(parseCity("koramangala to mysore palace", "bengaluru")).toBe("mysuru");
  });

  it("route", () => {
    expect(parseRoute("from mg road to lalbagh tomorrow")).toEqual({ originText: "mg road", destinationText: "lalbagh" });
    expect(parseRoute("majestic se koramangala jana hai")).toEqual({ originText: "majestic", destinationText: "koramangala" });
    expect(parseRoute("i want to go to cubbon park")).toEqual({ originText: null, destinationText: "cubbon park" });
    expect(parseRoute("want to explore bangalore")).toEqual({ originText: null, destinationText: null });
  });

  it("preference, interests, party, language", () => {
    const c = fallbackParse("We are 3 friends, sabse sasta, khana aur temples dekhna hai, 2 days");
    expect(c.preference).toBe("cheapest");
    expect(c.partySize).toBe(3);
    expect(c.interests).toEqual(expect.arrayContaining(["food", "spiritual"]));
    expect(c.language).toBe("hinglish");
    expect(fallbackParse("fastest way to majestic").preference).toBe("fastest");
    expect(fallbackParse("eco friendly trip").preference).toBe("greenest");
    expect(fallbackParse("me and 2 friends, history and shopping").partySize).toBe(3);
    expect(fallbackParse("Delhi 2 days").city).toBe("delhi");
    expect(fallbackParse("trip", "delhi").city).toBe("delhi");
    expect(fallbackParse("ladkiyon ke saath travel").womenOnlyCompanions).toBe(true);
  });
});
