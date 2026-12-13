import type { Mode, TransportOption } from "@/lib/schemas";

/** Main mode of an option = mode of its longest non-walk segment (walk only if it's all walk). */
export function mainMode(o: TransportOption): Mode {
  const nonWalk = o.segments.filter((s) => s.mode !== "walk");
  const pool = nonWalk.length ? nonWalk : o.segments;
  if (pool.length === 0) return o.modes.find((m) => m !== "walk") ?? o.modes[0] ?? "walk";
  return pool.reduce((a, b) => (b.km > a.km ? b : a)).mode;
}

/** Leg cost = midpoint of the option's band (same basis the scorer ranks on), whole party. */
export function optionCost(o: TransportOption): number {
  return Math.round((o.costMinInr + o.costMaxInr) / 2);
}

export function isCabOnly(o: TransportOption): boolean {
  return o.modes.includes("cab") && o.modes.every((m) => m === "cab" || m === "walk");
}
