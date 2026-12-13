import { beforeEach, describe, expect, it, vi } from "vitest";
import { ParseResponse } from "@/lib/schemas";

const generateStructured = vi.fn();
vi.mock("@/lib/ai/client", () => ({ generateStructured: (...a: unknown[]) => generateStructured(...a) }));

const { parseRequest, resolvePlaceText } = await import("./parse");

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

describe("resolvePlaceText", () => {
  it("recognises a specific landmark within place text", () => {
    expect(resolvePlaceText("bengaluru", "the cubbon park area")).toBe("cubbon_park");
    expect(resolvePlaceText("bengaluru", null)).toBeNull();
  });

  it.each(["Yelahanka railway station", "Mysuru airport", "Kempegowda Road"])("does not substitute another landmark for %s", (text) => {
    expect(resolvePlaceText("bengaluru", text)).toBeNull();
  });
});
