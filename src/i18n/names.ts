import type { Messages } from "./messages";

/** A state or UT name in the UI language (atlas id → translated name), falling back to the atlas's English name. */
export function stateName(t: Messages, s: { id: string; name: string }): string {
  return t.names.states[s.id] ?? s.name;
}

/** A priced city's name in the UI language, falling back to its English label. */
export function cityName(t: Messages, id: string, fallback: string): string {
  return t.names.cities[id] ?? fallback;
}

/** Fill `{count}`-style slots in a translated template. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
}
