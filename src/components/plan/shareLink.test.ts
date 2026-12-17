import { describe, expect, it } from "vitest";
import { parseSharedTrip, planLink, readSharedHash } from "./shareLink";

const trip = { days: 2, budgetInr: 3000, partySize: 1, preference: "balanced", safety: "high" } as const;

/** What the Plan page reads back from a link. */
const open = (link: string) => readSharedHash(new URL(link).hash.slice(1));

describe("shared plan links", () => {
  it("round-trips the prompt, edited details and slider budget", () => {
    const q = "Airport se Indiranagar & back, ₹3,000 100%";
    expect(open(planLink("https://example.test", q, trip, 4500))).toEqual({ query: q, trip: { edits: trip, newBudget: 4500 } });
  });

  it("keeps the request out of everything the browser sends to the server", () => {
    const url = new URL(planLink("https://example.test", "Goa trip", trip, null));
    expect(url.pathname + url.search).toBe("/plan");
  });

  it("ignores a # that isn't a shared trip", () => {
    for (const hash of ["", "top", "days=3", "q=%20", undefined]) expect(readSharedHash(hash)).toBeNull();
  });

  it("keeps 'no budget' and leaves out an unmoved slider", () => {
    expect(open(planLink("https://example.test", "Goa", { ...trip, budgetInr: null }, null))).toEqual({
      query: "Goa", trip: { edits: { ...trip, budgetInr: null }, newBudget: null },
    });
  });

  it("ignores missing and bad values", () => {
    expect(parseSharedTrip({})).toEqual({ edits: {}, newBudget: null });
    expect(parseSharedTrip({ days: "9", budget: "-5", party: "0", pref: "vip", safety: "max", newBudget: "1e9" })).toEqual({ edits: {}, newBudget: null });
  });

  it("replays a disruption and preserves the edited departure time", () => {
    const rescue = { change: { kind: "delay", minutes: 120 } as const, landmarkIds: ["mys_palace"], startingBudget: 2500 };
    const edits = { ...trip, departAt: "09:00" };
    expect(open(planLink("https://example.test", "Mysuru", edits, 2800, rescue))?.trip)
      .toEqual({ edits, newBudget: 2800, rescue });
  });

  it("reports when the link would be too long to send", () => {
    expect(planLink("https://example.test", "क".repeat(500), trip, null)).toBe("");
  });
});
