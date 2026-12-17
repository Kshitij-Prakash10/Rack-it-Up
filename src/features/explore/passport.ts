import type { AtlasState } from "./atlas";
import { REGION_LABEL, REGIONS, type Region } from "./shared";

/** Travel-passport badges, computed from the states a person marked as visited. Pure. */

export interface Badge {
  id: string;
  emoji: string;
  title: string;
  desc: string;
  have: number;
  need: number;
  earned: boolean;
}

const REGION_BADGE: Record<Region, { emoji: string; title: string }> = {
  north: { emoji: "🏔️", title: "North Star" },
  central: { emoji: "🐅", title: "Heart of India" },
  east: { emoji: "🛕", title: "East Wind" },
  west: { emoji: "🌅", title: "Westward Ho" },
  south: { emoji: "🌴", title: "Southern Spice" },
  northeast: { emoji: "🍃", title: "Seven Sisters & a Brother" },
  islands: { emoji: "🐚", title: "Island Hopper" },
};

const WEST_COAST = ["gujarat", "maharashtra", "goa", "karnataka", "kerala"];
const EAST_COAST = ["west-bengal", "odisha", "andhra-pradesh", "tamil-nadu", "puducherry"];

export function passportBadges(states: AtlasState[], visitedIds: string[]): Badge[] {
  const valid = new Set(states.map((s) => s.id));
  const visited = new Set(visitedIds.filter((id) => valid.has(id)));
  const n = visited.size;
  const count = (ids: string[]) => ids.filter((id) => visited.has(id)).length;
  const badge = (id: string, emoji: string, title: string, desc: string, have: number, need: number): Badge => ({
    id, emoji, title, desc, have: Math.min(have, need), need, earned: have >= need,
  });

  const out: Badge[] = [
    badge("first", "🛫", "First stamp", "Mark your first state or UT", n, 1),
    badge("five", "🎒", "Wanderer", "Visit 5 states or UTs", n, 5),
    badge("ten", "🧭", "Explorer", "Visit 10 states or UTs", n, 10),
    badge("half", "🗺️", "Half of India", "Visit 18 states or UTs", n, 18),
    badge("all", "🇮🇳", "Bharat Darshan", "Visit all 36 states and UTs", n, states.length),
  ];
  const uts = states.filter((s) => s.type === "ut").map((s) => s.id);
  out.push(badge("uts", "🏛️", "UT Collector", "Visit all 8 union territories", count(uts), uts.length));
  const coast = Math.min(1, count(WEST_COAST)) + Math.min(1, count(EAST_COAST));
  out.push(badge("coasts", "🌊", "Coast to Coast", "Visit a state on each coast", coast, 2));
  for (const r of REGIONS) {
    const ids = states.filter((s) => s.region === r).map((s) => s.id);
    const b = REGION_BADGE[r];
    out.push(badge(`region-${r}`, b.emoji, b.title, `Every state/UT in the ${REGION_LABEL[r]} (${ids.length})`, count(ids), ids.length));
  }
  return out;
}
