import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cityNames, computeCoverage, seedCoverage } from "./coverage";

const SEED = join(process.cwd(), "data/seed");
const CACHE = join(process.cwd(), "data/cache/osrm");
const read = (p: string) => JSON.parse(readFileSync(p, "utf8")) as unknown;

describe("seedCoverage", () => {
  const c = seedCoverage();
  const dirs = readdirSync(SEED).filter((d) => existsSync(join(SEED, d, "landmarks.json")));

  it("plans and moves in every seeded city folder", () => {
    expect(c.plan.length).toBe(dirs.length);
    expect([...c.plan].sort()).toEqual([...dirs].sort());
    const withMove = dirs.filter(
      (d) => existsSync(join(SEED, d, "tariffs.json")) && Object.keys((read(join(CACHE, `${d}.json`)) as { routes: object }).routes).length > 0,
    );
    expect([...c.move].sort()).toEqual(withMove.sort());
  });

  it("offers Match only where demo profiles are seeded (Bengaluru)", () => {
    const withProfiles = dirs.filter((d) => existsSync(join(SEED, d, "profiles.json")));
    expect(c.match).toEqual(withProfiles);
    expect(c.match).toEqual(["bengaluru"]);
  });

  it("totals landmarks and places from the seed files", () => {
    const sum = (file: string) => dirs.reduce((n, d) => n + (read(join(SEED, d, file)) as unknown[]).length, 0);
    expect(c.landmarks).toBe(sum("landmarks.json"));
    expect(c.places).toBe(sum("places.json"));
    expect(c.cachedRoutes).toBeGreaterThan(0);
  });

  it("labels cities with their display names", () => {
    expect(cityNames(["bengaluru", "thiruvananthapuram"])).toEqual(["Bengaluru", "Thiruvananthapuram"]);
  });
});

describe("computeCoverage", () => {
  it("needs places for Plan, tariffs and a cached route for Move, and profiles for Match", () => {
    const c = computeCoverage({
      cities: ["bengaluru", "delhi", "goa"],
      landmarkIds: (city) => (city === "goa" ? ["g1"] : ["a", "b"]),
      places: (city) => (city === "delhi" ? 0 : 3),
      tariffs: (city) => city !== "goa",
      cached: (city, a, b) => city !== "delhi" && a === "a" && b === "b",
      profiles: (city) => (city === "bengaluru" ? 5 : 0),
    });
    expect(c).toEqual({ plan: ["bengaluru", "goa"], move: ["bengaluru"], match: ["bengaluru"], landmarks: 5, places: 6, cachedRoutes: 1 });
  });
});
