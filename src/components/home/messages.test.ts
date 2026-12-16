import { describe, expect, it } from "vitest";
import { LOCALES } from "@/i18n/config";
import { MESSAGES } from "@/i18n/messages";

/** Every leaf string under `home`, with message functions called on sample arguments. */
function leaves(value: unknown, path = "home"): Array<[string, string]> {
  if (typeof value === "string") return [[path, value]];
  if (typeof value === "function") return [[path, String((value as (...a: unknown[]) => unknown)(7, 9))]];
  if (Array.isArray(value)) return value.flatMap((v, i) => leaves(v, `${path}.${i}`));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => leaves(v, `${path}.${k}`));
  return [];
}

/** Proper nouns that stay the same in every language. */
const SAME_EVERYWHERE = new Set(["home.sample.route"]);

describe("homepage copy", () => {
  const en = new Map(leaves(MESSAGES.en.home));

  it.each(LOCALES.filter((l) => l !== "en"))("%s translates every homepage string", (locale) => {
    const mine = new Map(leaves(MESSAGES[locale].home));
    expect([...mine.keys()].sort()).toEqual([...en.keys()].sort());
    const untranslated = [...mine].filter(([k, v]) => !SAME_EVERYWHERE.has(k) && v === en.get(k)).map(([k]) => k);
    expect(untranslated).toEqual([]);
  });

  it("never claims live traffic or verified safety", () => {
    for (const locale of LOCALES) {
      for (const [, v] of leaves(MESSAGES[locale].home)) expect(v).not.toMatch(/live traffic|verified|night-safe|\bsafe\b/i);
    }
  });
});
