/** Minutes since midnight for an "HH:MM" string. */
export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** Absolute minutes between two times of day, wrapping around midnight (23:50 vs 00:05 = 15). */
export function minutesApart(a: string, b: string): number {
  const d = Math.abs(toMinutes(a) - toMinutes(b)) % 1440;
  return Math.min(d, 1440 - d);
}
