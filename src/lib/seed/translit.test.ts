import { describe, expect, it } from "vitest";
import { cityIn } from "./cities";
import { resolveLandmark } from "./load";
import { devanagariToLatin } from "./translit";

describe("devanagariToLatin", () => {
  it("transliterates place names and maps loanwords", () => {
    expect(devanagariToLatin("इंदिरानगर")).toBe("indiranagar");
    expect(devanagariToLatin("कोरमंगला")).toBe("koramangala");
    expect(devanagariToLatin("एयरपोर्ट से इंदिरानगर")).toBe("airport se indiranagar");
    expect(devanagariToLatin("हवाई अड्डा")).toBe("airport");
    expect(devanagariToLatin("Airport")).toBe("Airport");
  });

  it("lets Devanagari places resolve to landmarks and cities", () => {
    expect(resolveLandmark("bengaluru", "एयरपोर्ट")?.id).toBe("blr_airport");
    expect(resolveLandmark("bengaluru", "इंदिरानगर")?.id).toBe("indiranagar");
    expect(resolveLandmark("bengaluru", "कोरमंगला")?.id).toBe("koramangala");
    expect(cityIn("दिल्ली में 2 दिन")).toBe("delhi");
    expect(cityIn("मुंबई घूमना है")).toBe("mumbai");
  });
});
