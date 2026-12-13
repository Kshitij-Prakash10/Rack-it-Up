import { describe, expect, it, vi } from "vitest";
import { MatchRequest, MatchResponse, Profile } from "@/lib/schemas";
import profilesJson from "../../../data/seed/bengaluru/profiles.json";

vi.mock("@/lib/ai/client", () => ({ generateReason: vi.fn(async () => null) }));

import { findCompanions } from "./index";

const hero = (user: Partial<MatchRequest["user"]> = {}, extra: Partial<MatchRequest> = {}) =>
  MatchRequest.parse({
    city: "bengaluru", fromLandmarkId: "blr_airport", toLandmarkId: "indiranagar", departAt: "22:00",
    user: { ageBand: "18-21", gender: "woman", sameGenderOnly: true, interests: ["history", "food"], dailyBudgetInr: 1200, style: "explorer", ...user },
    ...extra,
  });

describe("profiles.json", () => {
  it("validates and is demo-only, 18+, hero landmarks only", () => {
    const ps = Profile.array().parse(profilesJson);
    const hero = new Set(["blr_airport", "indiranagar", "mg_road", "majestic", "cubbon_park", "lalbagh", "koramangala", "church_street", "bangalore_palace", "vv_puram", "ulsoor_lake", "commercial_street", "iskcon", "tipu_palace", "malleshwaram", "jayanagar"]);
    expect(ps.length).toBeGreaterThanOrEqual(35);
    expect(new Set(ps.map((p) => p.id)).size).toBe(ps.length);
    for (const p of ps) {
      expect(hero.has(p.fromLandmarkId) && hero.has(p.toLandmarkId)).toBe(true);
      expect(p.isDemo).toBe(true);
    }
  });
});

describe("findCompanions (hero query)", () => {
  it("women-only hero query returns ≥2 women, top 3, valid response", async () => {
    const res = MatchResponse.parse(await findCompanions(hero(), { withWhy: true }));
    expect(res.companions.length).toBeGreaterThanOrEqual(2);
    expect(res.companions.length).toBeLessThanOrEqual(3);
    const byId = new Map(Profile.array().parse(profilesJson).map((p) => [p.id, p]));
    for (const c of res.companions) {
      expect(byId.get(c.profileId)?.gender).toBe("woman");
      expect(c.minutesApart).toBeLessThanOrEqual(20);
      expect(c.whySource).toBe("template");
      expect(c.why).not.toContain(c.firstName);
    }
    const scores = res.companions.map((c) => c.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
    expect(res.split.riders).toBe(1 + res.companions.length);
    expect(res.split.perHeadMaxInr).toBe(Math.ceil(res.split.totalFareMaxInr / res.split.riders));
    expect(res.split.cheaperThanSolo).toBe(res.split.perHeadMaxInr < res.split.bestSoloInr);
  });

  it("a man never sees women-only profiles", async () => {
    const res = await findCompanions(hero({ gender: "man", sameGenderOnly: false }));
    const byId = new Map(Profile.array().parse(profilesJson).map((p) => [p.id, p]));
    expect(res.companions.length).toBeGreaterThan(0);
    for (const c of res.companions) expect(byId.get(c.profileId)?.sameGenderOnly && byId.get(c.profileId)?.gender !== "man").toBeFalsy();
  });

  it("auto caps riders at 3", async () => {
    const res = await findCompanions(hero({ sameGenderOnly: false }, { vehicle: "auto" }));
    expect(res.split.vehicle).toBe("auto");
    expect(res.split.riders).toBe(Math.min(1 + res.companions.length, 3));
  });

  it("rejects unknown landmarks", async () => {
    await expect(findCompanions(hero({}, { toLandmarkId: "nowhere" }))).rejects.toThrow(/Unknown landmark/);
  });
});
