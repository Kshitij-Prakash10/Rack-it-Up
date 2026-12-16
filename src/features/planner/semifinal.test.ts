import { beforeEach, describe, expect, it, vi } from "vitest";
import { fallbackParse, parseTime } from "./fallback";
import { parseRequest } from "./parse";
import { buildPlan } from "./plan";

const { compareLeg, generateStructured } = vi.hoisted(() => ({ compareLeg: vi.fn(), generateStructured: vi.fn() }));
vi.mock("@/features/transport", () => ({ compareLeg }));
vi.mock("@/lib/ai/client", () => ({ generateStructured }));

const cab = {
  id: "cab", label: "Cab", modes: ["cab"], segments: [{ mode: "cab", km: 4 }],
  costMinInr: 80, costMaxInr: 120, co2g: 300, minutes: 20, excluded: false,
};

async function nightsPaid(text: string, extra = {}) {
  const { itinerary } = await buildPlan({ ...fallbackParse(text), ...extra });
  return itinerary.items.filter((i) => i.kind === "stay" && (i.estCostInr ?? 0) > 0).length;
}

describe("semi-final fixes", () => {
  beforeEach(() => {
    generateStructured.mockReset().mockResolvedValue(null);
    compareLeg.mockReset().mockResolvedValue({ options: [cab], recommendedId: "cab" });
  });

  it("charges nights, not days", async () => {
    expect(await nightsPaid("1 day Bangalore budget 1500")).toBe(0);
    expect(await nightsPaid("2 day trip to Mumbai under 4000")).toBe(1);
    expect(await nightsPaid("3 days in Goa budget 20000")).toBe(2);
    // Landing the evening before adds the arrival night.
    expect(await nightsPaid("2 days Bangalore", { originLandmarkId: "blr_airport", departAt: "22:00" })).toBe(2);
  });

  it("does not report a direct route as AI offline", async () => {
    const { source } = await buildPlan(fallbackParse("MG Road se Koramangala sham 7 baje"));
    expect(source).toBe("live");
  });

  it("reads 'sham 7 baje' as the evening", () => {
    expect(parseTime("mg road se koramangala sham 7 baje").departAt).toBe("19:00");
  });

  it("turns night rules on for trips that start after 21:00", async () => {
    const late = await parseRequest({ text: "Airport to Indiranagar at 10 pm", city: null });
    expect(late.constraints.safety).toBe("high");
    const day = await parseRequest({ text: "Airport to Indiranagar at 10 am", city: null });
    expect(day.constraints.safety).toBe("standard");
  });
});
