import { describe, expect, it } from "vitest";
import landmarksJson from "../../../data/seed/bengaluru/landmarks.json";
import placesJson from "../../../data/seed/bengaluru/places.json";
import tariffsJson from "../../../data/seed/bengaluru/tariffs.json";
import routeCacheJson from "../../../data/cache/osrm/bengaluru.json";
import { getCachedRoute, getLandmark, getLandmarks, getPlaces, getTariffs, resolveLandmark } from "./load";
import { City } from "@/lib/schemas";
import { Landmark, Place, RouteCache, Tariffs } from "./schemas";

const HERO_IDS = [
  "blr_airport", "indiranagar", "mg_road", "majestic", "cubbon_park", "lalbagh", "koramangala", "church_street",
  "bangalore_palace", "vv_puram", "ulsoor_lake", "commercial_street", "iskcon", "tipu_palace", "malleshwaram", "jayanagar",
];

describe("bengaluru seed files", () => {
  it("every seed file parses against its schema", () => {
    expect(Landmark.array().safeParse(landmarksJson).success).toBe(true);
    expect(Place.array().safeParse(placesJson).success).toBe(true);
    const t = Tariffs.safeParse(tariffsJson);
    if (!t.success) console.error(t.error.issues);
    expect(t.success).toBe(true);
    expect(RouteCache.safeParse(routeCacheJson).success).toBe(true);
  });

  it("all hero landmark IDs exist; ids are unique; ~30 landmarks inside Bengaluru", () => {
    for (const id of HERO_IDS) expect(getLandmark("bengaluru", id), id).toBeDefined();
    const ls = getLandmarks("bengaluru");
    expect(new Set(ls.map((l) => l.id)).size).toBe(ls.length);
    expect(ls.length).toBeGreaterThanOrEqual(28);
    for (const l of ls) {
      expect(l.lat).toBeGreaterThan(12.7);
      expect(l.lat).toBeLessThan(13.3);
      expect(l.lon).toBeGreaterThan(77.4);
      expect(l.lon).toBeLessThan(77.8);
      expect((l.metroStation === null) === (l.metroAccessKm === null)).toBe(true);
    }
  });

  it("places reference existing landmarks and have unique ids", () => {
    const places = getPlaces("bengaluru");
    expect(places.length).toBeGreaterThanOrEqual(30);
    expect(new Set(places.map((p) => p.id)).size).toBe(places.length);
    for (const p of places) expect(getLandmark("bengaluru", p.landmarkId), p.id).toBeDefined();
  });

  it.each([
    ["pl_planetarium", "planetarium"],
    ["pl_vidyarthi_bhavan", "vidyarthi_bhavan"],
    ["pl_ranga_shankara", "ranga_shankara"],
    ["pl_someshwara", "someshwara_temple"],
  ])("routes %s to its own venue in both directions", (placeId, landmarkId) => {
    expect(getPlaces("bengaluru").find((p) => p.id === placeId)?.landmarkId).toBe(landmarkId);
    for (const { id } of getLandmarks("bengaluru")) {
      if (id === landmarkId) continue;
      expect(getCachedRoute("bengaluru", id, landmarkId, "driving")?.km).toBeGreaterThan(0);
      expect(getCachedRoute("bengaluru", landmarkId, id, "driving")?.km).toBeGreaterThan(0);
    }
  });

  it("tariff sources referenced by sourceIds exist; bike taxi disallowed; metro CO2 estimated", () => {
    const t = getTariffs("bengaluru");
    const ids = new Set(t.sources.map((s) => s.id));
    const refs = [...t.auto.sourceIds, ...t.metro.sourceIds, ...t.bus.sourceIds, ...t.airportBus.sourceIds, ...t.cab.sourceIds, ...Object.values(t.co2.factors).flatMap((f) => f.sourceIds)];
    for (const r of refs) expect(ids.has(r), r).toBe(true);
    expect(t.bikeTaxiAllowed).toBe(false);
    expect(t.co2.factors.metro.estimated).toBe(true);
    expect(t.co2.factors.two_wheeler.estimated).toBe(true);
    for (const id of Object.keys(t.airportBus.dropPoints)) expect(getLandmark("bengaluru", id), id).toBeDefined();
  });

  it("every supported city has landmarks, places, a stay and routes between its own landmarks", () => {
    const seen = new Set<string>();
    for (const city of City.options) {
      const ids = new Set(getLandmarks(city).map((l) => l.id));
      expect(ids.size, city).toBeGreaterThan(8);
      for (const id of ids) {
        expect(seen.has(id), `${id} is reused across cities`).toBe(false);
        seen.add(id);
      }
      const places = getPlaces(city);
      expect(places.some((p) => p.kind === "stay"), city).toBe(true);
      for (const p of places) expect(ids.has(p.landmarkId), `${city}: ${p.id}`).toBe(true);
      expect(getTariffs(city).city).toBe(city);
      const [from, to] = [...ids];
      expect(getCachedRoute(city, from, to, "driving"), city).toBeDefined();
    }
  });
});

describe("resolveLandmark", () => {
  it.each([
    ["airport", "blr_airport"],
    ["KIA", "blr_airport"],
    ["Kempegowda airport", "blr_airport"],
    ["Hebbal", "hebbal"],
    ["Silk Board", "silk_board"],
    ["Marathahalli", "marathahalli"],
    ["BTM", "btm_layout"],
    ["BTM Layout", "btm_layout"],
    ["indiranagar hostel", "indiranagar"],
    ["Indiranagar Hostel", "indiranagar"],
    ["indranagar", "indiranagar"],
    ["majestic", "majestic"],
    ["MG Road", "mg_road"],
    ["kormangla", "koramangala"],
    ["Tipu Sultan Palace", "tipu_palace"],
    ["lalbag", "lalbagh"],
    ["cubbon_park", "cubbon_park"],
  ])("%s → %s", (text, id) => {
    expect(resolveLandmark("bengaluru", text)?.id).toBe(id);
  });

  it("returns null for unknown text", () => {
    expect(resolveLandmark("bengaluru", "eiffel tower")).toBeNull();
    expect(resolveLandmark("bengaluru", "Kempegowda")).toBeNull();
    expect(resolveLandmark("bengaluru", "")).toBeNull();
  });

  it("resolves landmarks in the trip's own city only", () => {
    expect(resolveLandmark("delhi", "airport")?.id).toBe("del_airport");
    expect(resolveLandmark("varanasi", "Assi Ghat")?.id).toBe("vns_assi");
    expect(resolveLandmark("hyderabad", "Charminar Hyderabad")?.id).toBe("hyd_charminar");
    expect(resolveLandmark("bengaluru", "Charminar")).toBeNull();
  });
});
