import type { AtlasState } from "./atlas";

/** Pure helpers for "where to go this month", from the atlas's bestTime strings ("Oct–Mar", "Mar–Jun, Sep–Nov"). */

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;

const idx = (m: string) => MONTHS.findIndex((x) => x.toLowerCase() === m.slice(0, 3).toLowerCase());

/** Month indexes (0 = Jan) covered by a bestTime string; ranges wrap over the new year. Notes in brackets are ignored. */
export function monthsFromBestTime(text: string): number[] {
  const out = new Set<number>();
  for (const part of text.replace(/\([^)]*\)/g, "").split(",")) {
    const m = part.trim().match(/^([A-Za-z]{3})[a-z]*\s*(?:[–—-]\s*([A-Za-z]{3})[a-z]*)?$/);
    if (!m) continue;
    const a = idx(m[1]);
    const b = m[2] ? idx(m[2]) : a;
    if (a < 0 || b < 0) continue;
    for (let i = a; ; i = (i + 1) % 12) {
      out.add(i);
      if (i === b) break;
    }
  }
  return [...out].sort((x, y) => x - y);
}

export function inSeason(states: AtlasState[], month: number): AtlasState[] {
  return states.filter((s) => monthsFromBestTime(s.bestTime).includes(month));
}

/** Month index in India (IST), for server and client alike. */
export function currentMonthIST(now = new Date()): number {
  return new Date(now.getTime() + 330 * 60_000).getUTCMonth();
}

/** Monsoon months for most of India (Jun–Sep); used for gentle "rain likely" hints, not forecasts. */
export const MONSOON = [5, 6, 7, 8];
