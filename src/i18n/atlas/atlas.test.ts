import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { getAtlas } from "@/features/explore/atlas";
import { atlasEn, cityLabel } from "./display";
import { atlasHi } from "./hi";
import { atlasKn } from "./kn";
import { localBestTime, localizeStates } from "./localize";
import { atlasMr } from "./mr";
import { atlasTa } from "./ta";
import { atlasTe } from "./te";
import type { AtlasText } from "./types";

const LOCALES: [string, AtlasText][] = [
  ["hi", atlasHi],
  ["kn", atlasKn],
  ["mr", atlasMr],
  ["ta", atlasTa],
  ["te", atlasTe],
];
const states = getAtlas().states;
const languages = new Set(states.flatMap((s) => s.languages));

describe.each(LOCALES)("atlas text %s", (_locale, text) => {
  it("covers every state and nothing else", () => {
    expect(Object.keys(text.states).sort()).toEqual(states.map((s) => s.id).sort());
  });

  it("matches the English list lengths and tips", () => {
    for (const s of states) {
      const tr = text.states[s.id]!;
      expect([s.id, tr.famousFor.length]).toEqual([s.id, s.famousFor.length]);
      expect([s.id, tr.foods.length]).toEqual([s.id, s.foods.length]);
      expect([s.id, tr.festivals.length]).toEqual([s.id, s.festivals.length]);
      expect([s.id, tr.cities.length]).toEqual([s.id, s.cities.length]);
      expect([s.id, tr.tip === null]).toEqual([s.id, s.tip === null]);
    }
  });

  it("names every language", () => {
    for (const l of languages) expect([l, Boolean(text.langs[l])]).toEqual([l, true]);
  });
});

describe("localizeStates", () => {
  it("leaves English untouched", () => {
    expect(localizeStates(states, "en")).toBe(states);
  });

  it("translates display text but keeps ids, English names and the English originals", () => {
    const ta = localizeStates(states, "ta");
    ta.forEach((s, i) => {
      const en = states[i]!;
      expect(s.id).toBe(en.id);
      expect(s.cities.map((c) => c.name)).toEqual(en.cities.map((c) => c.name));
      expect(atlasEn(s)).toMatchObject({ capital: en.capital, bestTime: en.bestTime, foods: en.foods });
      expect(s.tagline).toBe(atlasTa.states[en.id]!.tagline);
      expect(s.cities.map(cityLabel)).toEqual(atlasTa.states[en.id]!.cities.map((c) => c[0]));
    });
  });

  it("localizes month names in best time", () => {
    expect(localBestTime("Oct–Mar", "hi")).not.toContain("Oct");
    expect(localBestTime("Oct–Mar", "en")).toBe("Oct–Mar");
  });
});
