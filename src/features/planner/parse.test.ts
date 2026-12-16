import { beforeEach, describe, expect, it, vi } from "vitest";
import { ParseResponse } from "@/lib/schemas";

const generateStructured = vi.fn();
vi.mock("@/lib/ai/client", () => ({ generateStructured: (...a: unknown[]) => generateStructured(...a) }));

const { parseRequest, resolvePlaceText, tripCity } = await import("./parse");

describe("parseRequest (no LLM → fallback)", () => {
  beforeEach(() => generateStructured.mockReset().mockResolvedValue(null));

  it("Priya hero prompt", async () => {
    const r = await parseRequest({ text: "Kal Bangalore ghoomna hai, budget 3000, raat ko safe travel chahiye", city: null });
    expect(ParseResponse.safeParse(r).success).toBe(true);
    expect(r.source).toBe("fallback");
    expect(r.provider).toBeNull();
    expect(r.constraints).toMatchObject({ city: "bengaluru", days: 2, budgetInr: 3000, safety: "high", language: "hinglish" });
  });

  it("Move hero prompt resolves landmark IDs in code", async () => {
    const r = await parseRequest({ text: "Airport to Indiranagar hostel at 10 pm, cheapest safe option", city: null });
    expect(r.constraints).toMatchObject({
      originLandmarkId: "blr_airport",
      destinationLandmarkId: "indiranagar",
      departAt: "22:00",
      preference: "cheapest",
      safety: "high",
    });
  });

  it("Hinglish route with se", async () => {
    const r = await parseRequest({ text: "majestic se mg road jana hai subah", city: null });
    expect(r.constraints.originLandmarkId).toBe("majestic");
    expect(r.constraints.destinationLandmarkId).toBe("mg_road");
  });

  it("recognises a named airport on arrival", async () => {
    const r = await parseRequest({ text: "I land at Bangalore airport at 9:40 pm and need to get to Indiranagar", city: null });
    expect(r.constraints).toMatchObject({ originLandmarkId: "blr_airport", destinationLandmarkId: "indiranagar", departAt: "21:40" });
  });
});

describe("parseRequest (LLM path)", () => {
  it("keeps LLM fields but resolves landmark IDs in code (ignores LLM IDs)", async () => {
    generateStructured.mockReset().mockResolvedValue({
      provider: "mock",
      data: {
        city: "bengaluru", originText: "kia", destinationText: "indiranagar", originLandmarkId: "made_up", destinationLandmarkId: null,
        days: 1, budgetInr: null, partySize: 1, departAt: "22:00", timeSlot: "night", preference: "cheapest", safety: "high",
        language: "en", interests: ["Food"], womenOnlyCompanions: false,
      },
    });
    const r = await parseRequest({ text: "kia to indiranagar 10pm", city: null });
    expect(r.source).toBe("live");
    expect(r.provider).toBe("mock");
    expect(r.constraints.originLandmarkId).toBe("blr_airport");
    expect(r.constraints.destinationLandmarkId).toBe("indiranagar");
    expect(r.constraints.interests).toEqual(["food"]);
  });
});

const modelAnswer = {
  city: "bengaluru", originText: null, destinationText: null, originLandmarkId: null, destinationLandmarkId: null,
  days: 2, budgetInr: 5000, partySize: 1, departAt: null, timeSlot: null, preference: "balanced", safety: "standard",
  language: "en", interests: [], womenOnlyCompanions: false,
};

describe("explicit trip intent beats a wrong model answer", () => {
  const live = (over: Record<string, unknown>) => generateStructured.mockReset().mockResolvedValue({ provider: "mock", data: { ...modelAnswer, ...over } });

  it.each([
    ["Hyderabad to Varanasi, 2 days of sightseeing, budget 5000", { city: "hyderabad" }, "varanasi", "Hyderabad", "Varanasi"],
    ["Hyderabad to Varanasi, 2 days of sightseeing, budget 5000", { city: "hyderabad", originText: "Varanasi", destinationText: "Hyderabad" }, "varanasi", "Hyderabad", "Varanasi"],
    ["Varanasi to Hyderabad, 2 days of sightseeing, budget 5000", { city: "varanasi" }, "hyderabad", "Varanasi", "Hyderabad"],
    ["Surat to Pune, 2 days, budget 4000", {}, "pune", "Surat", "Pune"],
    ["2 days in Mysore, history, budget 3000", { interests: ["history"] }, "mysuru", null, "Mysore"],
  ])("%s (model: %j)", async (text, over, city, originText, destinationText) => {
    live(over);
    const r = await parseRequest({ text, city: null });
    expect(r.source).toBe("live");
    expect(r.constraints).toMatchObject({ city, originText, destinationText });
  });

  it("keeps an unsupported destination the model dropped, so the planner can refuse it", async () => {
    live({ interests: ["culture", "food"] });
    const r = await parseRequest({ text: "Plan 2 days of sightseeing in Surat, budget ₹5,000 for one person, with culture and local food.", city: null });
    expect(r.constraints).toMatchObject({ destinationText: "Surat", destinationLandmarkId: null, interests: ["culture", "food"] });
  });

  it("keeps the model's start and end when they are places in the named city", async () => {
    live({ city: "mumbai", originText: "Bandra", destinationText: "Gateway of India" });
    const r = await parseRequest({ text: "2 days in Mumbai, from Bandra to Gateway of India", city: null });
    expect(r.constraints).toMatchObject({ city: "mumbai", originText: "Bandra", destinationText: "Gateway of India" });
  });

  it("adds sightseeing only when the traveller asks for it, never from a landmark", async () => {
    live({ originText: "Koramangala", destinationText: "Bannerghatta Biological Park", days: 1, budgetInr: 2500 });
    const asked = await parseRequest({ text: "Plan 1 day of sightseeing from Koramangala to Bannerghatta Biological Park, budget 2500", city: null });
    expect(asked.constraints).toMatchObject({ interests: ["sightseeing"], originLandmarkId: "koramangala", destinationLandmarkId: "bannerghatta_park" });

    live({ originText: "Koramangala", destinationText: "Bannerghatta Biological Park", days: 1, interests: ["sightseeing", "nature"] });
    const ride = await parseRequest({ text: "Koramangala to Bannerghatta Biological Park at 9 am", city: null });
    expect(ride.constraints.interests).toEqual(["nature"]);
  });

  it("keeps the model's airport transfer as is", async () => {
    live({ originText: "airport", destinationText: "indiranagar hostel", days: 1, budgetInr: null, departAt: "22:00" });
    const r = await parseRequest({ text: "Airport to Indiranagar hostel at 10 pm, cheapest safe option", city: null });
    expect(r.constraints).toMatchObject({ city: "bengaluru", originLandmarkId: "blr_airport", destinationLandmarkId: "indiranagar", interests: [] });
  });
});

describe("explicit trip intent with no provider", () => {
  beforeEach(() => generateStructured.mockReset().mockResolvedValue(null));

  it.each([
    ["Hyderabad to Varanasi, 2 days of sightseeing, budget 5000", "varanasi", "hyderabad", "varanasi"],
    ["Plan 2 days of sightseeing in Surat, budget ₹5,000 for one person, with culture and local food.", "bengaluru", null, "Surat"],
    ["Surat to Pune, 2 days, budget 4000", "pune", "surat", "pune"],
  ])("%s", async (text, city, originText, destinationText) => {
    const r = await parseRequest({ text, city: null });
    expect(r.source).toBe("fallback");
    expect(r.constraints).toMatchObject({ city, originText, destinationText, budgetInr: expect.any(Number) });
  });

  it("marks an explicit one-day sightseeing trip between two places", async () => {
    const r = await parseRequest({ text: "Plan 1 day of sightseeing from Koramangala to Bannerghatta Biological Park, budget 2500", city: null });
    expect(r.constraints).toMatchObject({ days: 1, budgetInr: 2500, interests: ["sightseeing"], originLandmarkId: "koramangala", destinationLandmarkId: "bannerghatta_park" });
  });
});

describe("tripCity", () => {
  it("respects a local landmark that shares a city's name", () => {
    expect(tripCity("kochi", "Fort Kochi", "Kashi Art Cafe")).toBe("kochi");
    expect(tripCity("bengaluru", "Koramangala", "Mysore Palace")).toBe("mysuru");
    expect(tripCity("bengaluru", "Hyderabad", "Varanasi")).toBe("varanasi");
    expect(tripCity("bengaluru", "airport", "Kashi Vishwanath Temple")).toBe("varanasi");
  });
});

describe("resolvePlaceText", () => {
  it("recognises a specific landmark within place text", () => {
    expect(resolvePlaceText("bengaluru", "the cubbon park area")).toBe("cubbon_park");
    expect(resolvePlaceText("bengaluru", null)).toBeNull();
  });

  it.each(["Yelahanka railway station", "Mysuru airport", "Kempegowda Road"])("does not substitute another landmark for %s", (text) => {
    expect(resolvePlaceText("bengaluru", text)).toBeNull();
  });
});
