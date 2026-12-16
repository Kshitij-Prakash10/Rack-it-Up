import type { AtlasCity, AtlasState } from "@/features/explore/atlas";

/**
 * Client-safe helpers for atlas data that the server may have translated (see ./localize.ts).
 * Translated states keep their English originals under `en`, so search, season maths and
 * packing rules keep working on the English text.
 */

export type AtlasEnglish = Pick<AtlasState, "capital" | "bestTime" | "tip" | "famousFor" | "foods" | "festivals">;

/** The English fields of a state, whether or not it was translated. */
export function atlasEn(s: AtlasState): AtlasEnglish {
  return (s as AtlasState & { en?: AtlasEnglish }).en ?? s;
}

/** A city's display name: translated label if there is one, else the English name (which stays the id). */
export function cityLabel(c: Pick<AtlasCity, "name">): string {
  return (c as { label?: string }).label ?? c.name;
}
