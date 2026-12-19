import { describe, expect, it } from "vitest";
import { fallbackParse } from "./fallback";

describe("Hindi in Devanagari (offline parser)", () => {
  it("reads places, time, days and budget", () => {
    const c = fallbackParse("एयरपोर्ट से इंदिरानगर रात 10 बजे, 2 दिन, बजट 3000");
    expect(c.originText).toBeTruthy();
    expect(c.destinationText).toBeTruthy();
    expect(c.departAt).toBe("22:00");
    expect(c.days).toBe(2);
    expect(c.budgetInr).toBe(3000);
    expect(c.language).toBe("hi");
  });

  it("reads a city written in Devanagari", () => {
    expect(fallbackParse("दिल्ली में 2 दिन घूमना है").city).toBe("delhi");
    expect(fallbackParse("मुंबई 3 दिन सस्ता").preference).toBe("cheapest");
  });
});
