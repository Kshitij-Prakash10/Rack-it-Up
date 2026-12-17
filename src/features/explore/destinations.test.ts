import { describe, expect, it, vi } from "vitest";
import { buildPlan, parseRequest } from "@/features/planner";
import { compareLeg } from "@/features/transport";
import { getCachedRoute, getLandmark, getPlaces, hasTariffs } from "@/lib/seed/load";
import { allCities, getAtlas } from "./atlas";
import { destinationLinks, destinationRoutes } from "./destinations";
import { searchAtlas } from "./search";

vi.mock("server-only", () => ({}));

const planQuery = (city: string) => `2 days in ${city}, budget 4000`;
const atlas = new Map(allCities().map((c) => [c.id, c]));

describe("Explore destination routes", () => {
  it.each(Object.keys(destinationRoutes))("has cached directions and exact Move IDs for %s", async (id) => {
    const destination = atlas.get(id);
    expect(destination).toBeDefined();
    const { city, route, moveHref } = destinationLinks(id, destination!, planQuery);
    expect(city).toBe(route!.city);
    expect(destination!.live).toBe(city);
    expect(hasTariffs(city!)).toBe(true);
    expect(getLandmark(city!, route!.from)).toBeDefined();
    expect(getLandmark(city!, route!.to)).toBeDefined();
    expect(getCachedRoute(city!, route!.from, route!.to, "driving")?.km).toBeGreaterThan(0);
    expect(getCachedRoute(city!, route!.to, route!.from, "driving")?.km).toBeGreaterThan(0);
    const move = new URL(moveHref!, "https://example.com").searchParams;
    expect(move.get("city")).toBe(city);
    expect(move.get("from")).toBe(route!.from);
    expect(move.get("to")).toBe(route!.to);
    const result = await compareLeg({
      city: city!, fromLandmarkId: route!.from, toLandmarkId: route!.to, from: null, to: null,
      departAt: "10:00", partySize: 1, preference: "balanced", safety: "standard", rainCheck: false,
    });
    expect(result.options.some((option) => !option.excluded)).toBe(true);
  });

  it.each(Object.keys(destinationRoutes).filter((id) => destinationRoutes[id]?.planStop))(
    "includes the chosen place in a fallback itinerary for %s", async (id) => {
      const { route, planHref } = destinationLinks(id, atlas.get(id)!, planQuery);
      expect(getPlaces(route!.city).some((p) => p.landmarkId === route!.to && p.kind === "visit")).toBe(true);
      const text = new URL(planHref!, "https://example.com").searchParams.get("q")!;
      const { constraints } = await parseRequest({ text, city: null });
      expect(constraints.city).toBe(route!.city);
      expect(constraints.destinationLandmarkId).toBe(route!.to);
      const { itinerary } = await buildPlan(constraints);
      expect(itinerary.items.some((item) => item.placeLandmarkId === route!.to)).toBe(true);
    },
  );

  it("finds exact attractions by landmark name as well as destinations", () => {
    expect(searchAtlas(getAtlas().states, "Shore Temple")[0]?.id).toBe("tamil-nadu/mahabalipuram");
    expect(searchAtlas(getAtlas().states, "Amer Fort")[0]?.id).toBe("rajasthan/amer");
  });

  it.each(["gujarat/surat", "andhra-pradesh/visakhapatnam", "madhya-pradesh/indore"])(
    "shows no pricing or planning links for %s", (id) => {
      expect(atlas.has(id)).toBe(true);
      expect(destinationLinks(id, atlas.get(id)!, planQuery)).toMatchObject({ city: null, planHref: null, moveHref: null });
    },
  );
});
