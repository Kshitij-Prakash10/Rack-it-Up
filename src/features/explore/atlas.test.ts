import { describe, expect, it } from "vitest";
import { City } from "@/lib/schemas";
import { getLandmarks } from "@/lib/seed/load";
import atlasJson from "../../../data/india/atlas.json";
import { Atlas, allCities, atlasStats, getAtlas, getState } from "./atlas";
import { coverageMessage, uncoveredDestination, uncoveredPlace } from "./coverage";
import { normalizeQuery, searchAtlas } from "./search";

describe("India atlas data", () => {
  it("parses against its schema with 28 states and 8 union territories", () => {
    const parsed = Atlas.safeParse(atlasJson);
    if (!parsed.success) console.error(parsed.error.issues.slice(0, 5));
    expect(parsed.success).toBe(true);
    const stats = atlasStats();
    expect(stats.states).toBe(28);
    expect(stats.uts).toBe(8);
    expect(stats.cities).toBeGreaterThanOrEqual(170);
  });

  it("has unique ids, codes and tile-map cells", () => {
    const states = getAtlas().states;
    expect(new Set(states.map((s) => s.id)).size).toBe(36);
    expect(new Set(states.map((s) => s.code)).size).toBe(36);
    expect(new Set(states.map((s) => `${s.grid.row}:${s.grid.col}`)).size).toBe(36);
    expect(new Set(allCities().map((c) => c.id)).size).toBe(allCities().length);
  });

  it("links every seeded SmartJourney city, and only real ones", () => {
    const live = new Set(allCities().map((c) => c.live).filter(Boolean));
    expect([...live].sort()).toEqual([...City.options].sort());
  });

  it("places each live city near its seeded landmarks", () => {
    for (const c of allCities().filter((x) => x.live)) {
      const ls = getLandmarks(c.live!);
      const near = ls.some((l) => Math.abs(l.lat - c.lat) < 0.6 && Math.abs(l.lon - c.lon) < 0.6);
      expect(near, c.name).toBe(true);
    }
  });

  it("uses the current names for renamed places", () => {
    expect(getState("andaman-and-nicobar")?.capital).toBe("Sri Vijaya Puram");
    expect(getState("dnh-daman-diu")?.type).toBe("ut");
  });
});

describe("searchAtlas", () => {
  const states = getAtlas().states;

  it("finds cities by name and alias", () => {
    expect(searchAtlas(states, "Manali")[0]).toMatchObject({ kind: "city", name: "Manali", stateId: "himachal-pradesh" });
    expect(searchAtlas(states, "bombay")[0]).toMatchObject({ name: "Mumbai", live: "mumbai" });
    expect(searchAtlas(states, "Dzukou")[0]).toMatchObject({ kind: "city", name: "Dzukou Valley", stateId: "nagaland" });
  });

  it("finds states by code, capital and what they're famous for", () => {
    expect(searchAtlas(states, "KL")[0]).toMatchObject({ kind: "state", stateId: "kerala" });
    expect(searchAtlas(states, "biryani").map((h) => h.stateId)).toContain("telangana");
    expect(searchAtlas(states, "goa")[0]).toMatchObject({ kind: "state", stateId: "goa" });
  });

  it("filters by region, caps results and ignores empty queries", () => {
    expect(searchAtlas(states, "a", { region: "northeast" }).every((h) => h.region === "northeast")).toBe(true);
    expect(searchAtlas(states, "a", { limit: 5 })).toHaveLength(5);
    expect(searchAtlas(states, "   ")).toEqual([]);
    expect(normalizeQuery("Dzükou  Valley!")).toBe("dzukou valley");
  });
});

describe("coverage guard", () => {
  it("flags uncovered destinations with their state", () => {
    expect(uncoveredPlace("3 days in Gangtok, budget 5000")).toMatchObject({ place: "Gangtok", stateId: "sikkim", suggestions: [] });
    expect(uncoveredPlace("Dharamshala 3 days")).toMatchObject({ stateId: "himachal-pradesh", suggestions: ["shimla", "manali"] });
    expect(uncoveredPlace("Kerala backwaters trip")).toMatchObject({ place: "Kerala", stateId: "kerala" });
    expect(uncoveredPlace("Nubra valley bike trip")).toMatchObject({ stateId: "ladakh", suggestions: ["leh"] });
    expect(uncoveredPlace("Gulmarg 2 days")).toMatchObject({ stateId: "jammu-and-kashmir", suggestions: ["srinagar"] });
  });

  it("suggests the seeded city when the state has one", () => {
    const hit = uncoveredPlace("Rajasthan road trip, 4 din")!;
    expect(hit).toMatchObject({ place: "Rajasthan" });
    expect(hit.suggestions).toEqual(expect.arrayContaining(["jaipur", "udaipur", "jodhpur", "jaisalmer"]));
    expect(coverageMessage(hit)).toContain("In Rajasthan we can plan Jaipur");
    expect(uncoveredPlace("Udaipur 2 days")).toBeNull();
    expect(uncoveredPlace("3 days in Shimla")).toBeNull();
  });

  it("never blocks requests for cities we serve or their landmarks", () => {
    expect(uncoveredPlace("Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000")).toBeNull();
    expect(uncoveredPlace("Majestic se MG Road at 9am")).toBeNull();
    expect(uncoveredPlace("2 days in Jaipur")).toBeNull();
    expect(uncoveredPlace("leh ladakh bike trip")).toBeNull();
    expect(uncoveredPlace("Vizag 2 days, RK Beach and Kailasagiri")).toBeNull();
    expect(uncoveredPlace("Delhi trip from airport, budget 4000")).toBeNull();
    expect(uncoveredPlace("Goa beaches 3 days")).toBeNull();
    expect(uncoveredPlace("Fatehpur Sikri day trip")).toBeNull();
    expect(uncoveredPlace("pani puri aur chaat khana hai")).toBeNull();
    expect(uncoveredPlace("main gaya tha market")).toBeNull();
  });

  it("checks a parsed destination on its own", () => {
    expect(uncoveredDestination("Kodaikanal")).toMatchObject({ place: "Kodaikanal", stateId: "tamil-nadu" });
    expect(uncoveredDestination("Ooty")).toBeNull();
    expect(uncoveredDestination("Varanasi")).toBeNull();
    expect(uncoveredDestination(null)).toBeNull();
  });
});
