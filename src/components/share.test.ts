import { describe, expect, it } from "vitest";
import { isLateRide, planShareText, whatsappUrl } from "./share";

const item = { placeLandmarkId: null, costEstimated: true, note: null, timeSlot: "midday" as const };

describe("sharing", () => {
  it("lists each day's stops with the total and link", () => {
    const text = planShareText(
      {
        days: 1,
        items: [
          { ...item, id: "b", day: 1, order: 1, title: "Cubbon Park", kind: "visit", estCostInr: 0 },
          { ...item, id: "a", day: 1, order: 0, title: "Start from Indiranagar", kind: "stay", estCostInr: 0 },
        ],
      },
      { heading: "1-day plan", day: (d) => `Day ${d}`, total: "Total ₹100", estimates: "Estimates" },
      "https://example.test",
    );
    expect(text).toBe("1-day plan\nDay 1: Cubbon Park\nTotal ₹100\nEstimates\nhttps://example.test");
  });

  it("encodes the message for WhatsApp", () => {
    expect(whatsappUrl("a & b\n₹1")).toBe("https://wa.me/?text=a%20%26%20b%0A%E2%82%B91");
  });

  it("treats 21:00 to 05:00 as a late ride", () => {
    expect(["20:59", "21:00", "04:59", "05:00"].map(isLateRide)).toEqual([false, true, true, false]);
  });
});
