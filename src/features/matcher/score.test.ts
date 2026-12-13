import { describe, expect, it } from "vitest";
import type { MatchUser, Profile } from "@/lib/schemas";
import { budgetCloseness, jaccard, rankCandidates, scoreCandidate, styleMatch, timeOverlap } from "./score";

const p: Profile = {
  id: "s1", firstName: "Test", college: "Test College", city: "bengaluru", ageBand: "22-25", gender: "woman",
  sameGenderOnly: false, interests: ["History", "food", "music"], dailyBudgetInr: 1500, style: "explorer",
  fromLandmarkId: "a", toLandmarkId: "b", departAt: "22:10", discoverable: true, isDemo: true,
};
const u: MatchUser = { ageBand: "22-25", gender: "woman", sameGenderOnly: false, interests: ["history", "food"], dailyBudgetInr: 1000, style: "explorer" };

describe("score components", () => {
  it("computes Jaccard case-insensitively", () => {
    expect(jaccard(["history", "food"], ["History", "food", "music"])).toBeCloseTo(2 / 3);
    expect(jaccard([], [])).toBe(0);
  });
  it("time overlap is 1 − apart/window, clamped", () => {
    expect(timeOverlap(10, 20)).toBe(0.5);
    expect(timeOverlap(30, 20)).toBe(0);
    expect(timeOverlap(0, 20)).toBe(1);
  });
  it("budget closeness and style match with neutral unknowns", () => {
    expect(budgetCloseness(1000, 1500)).toBeCloseTo(1 - 500 / 1500);
    expect(budgetCloseness(null, 1500)).toBe(0.5);
    expect(styleMatch("budget", "budget")).toBe(1);
    expect(styleMatch("budget", "foodie")).toBe(0);
    expect(styleMatch(null, "foodie")).toBe(0.5);
  });
  it("weights 0.5/0.25/0.15/0.10 and lists shared interests", () => {
    const s = scoreCandidate(u, "22:00", 20, p);
    expect(s.minutesApart).toBe(10);
    expect(s.sharedInterests).toEqual(["food", "history"]);
    const expected = 0.5 * 0.667 + 0.25 * 0.5 + 0.15 * 0.667 + 0.1 * 1;
    expect(s.score).toBeCloseTo(expected, 2);
    expect(s.score).toBeLessThanOrEqual(1);
  });
  it("ranks by score desc", () => {
    const a = scoreCandidate(u, "22:00", 20, p);
    const b = scoreCandidate(u, "22:00", 20, { ...p, id: "s2", interests: ["shopping"] });
    expect(rankCandidates([b, a]).map((x) => x.profile.id)).toEqual(["s1", "s2"]);
  });
});
