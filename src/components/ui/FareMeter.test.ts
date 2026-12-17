import { describe, expect, it } from "vitest";
import { splitFareTokens } from "./FareMeter";

describe("splitFareTokens", () => {
  it("splits formatted rupee strings into right-to-left indexed digits and static chars", () => {
    const tokens = splitFareTokens("~₹2,196");
    expect(tokens).toEqual([
      { kind: "char", value: "~", rtlIndex: -1 },
      { kind: "char", value: "₹", rtlIndex: -1 },
      { kind: "digit", value: "2", rtlIndex: 3 },
      { kind: "char", value: ",", rtlIndex: -1 },
      { kind: "digit", value: "1", rtlIndex: 2 },
      { kind: "digit", value: "9", rtlIndex: 1 },
      { kind: "digit", value: "6", rtlIndex: 0 },
    ]);
  });

  it("handles fare ranges and decimals cleanly", () => {
    const tokens = splitFareTokens("₹199–538");
    const digits = tokens.filter((t) => t.kind === "digit");
    expect(digits.map((d) => d.value)).toEqual(["1", "9", "9", "5", "3", "8"]);
    expect(digits.map((d) => d.rtlIndex)).toEqual([5, 4, 3, 2, 1, 0]);
  });

  it("handles strings with no digits", () => {
    const tokens = splitFareTokens("Free");
    expect(tokens.every((t) => t.kind === "char" && t.rtlIndex === -1)).toBe(true);
  });
});
