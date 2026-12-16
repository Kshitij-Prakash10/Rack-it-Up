import { describe, expect, it } from "vitest";
import { parseSharedTrip, planLink } from "./shareLink";

const trip = { days: 2, budgetInr: 3000, partySize: 1, preference: "balanced", safety: "high" } as const;

/** What the Plan page reads back from a link. */
const open = (link: string) => {
  const p = Object.fromEntries(new URL(link).searchParams);
  return { q: p.q, ...parseSharedTrip(p) };
};

describe("shared plan links", () => {
  it("round-trips the prompt, edited details and slider budget", () => {
    const q = "Airport se Indiranagar & back, ₹3,000 100%";
    expect(open(planLink("https://example.test", q, trip, 4500))).toEqual({ q, edits: trip, newBudget: 4500 });
  });

  it("keeps 'no budget' and leaves out an unmoved slider", () => {
    expect(open(planLink("https://example.test", "Goa", { ...trip, budgetInr: null }, null))).toEqual({
      q: "Goa", edits: { ...trip, budgetInr: null }, newBudget: null,
    });
  });

  it("ignores missing and bad values", () => {
    expect(parseSharedTrip({})).toEqual({ edits: {}, newBudget: null });
    expect(parseSharedTrip({ days: "9", budget: "-5", party: "0", pref: "vip", safety: "max", newBudget: "1e9" })).toEqual({ edits: {}, newBudget: null });
  });

  it("falls back to the home page when the link would be too long to send", () => {
    expect(planLink("https://example.test", "क".repeat(500), trip, null)).toBe("https://example.test");
  });
});
