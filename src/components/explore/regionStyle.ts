import type { Region } from "@/features/explore/shared";

/** Region identity colour (CSS var, light/dark aware) and the label ink that reads on it. */
export function regionColor(r: Region): string {
  return `var(--rg-${r})`;
}

/** Dark ink on yellow (west), white elsewhere — per the palette's label rule. */
export function regionInk(r: Region): string {
  return r === "west" ? "#1e1537" : "#ffffff";
}

export const REGION_EMOJI: Record<Region, string> = {
  north: "🏔️",
  central: "🐅",
  east: "🛕",
  west: "🏖️",
  south: "🌴",
  northeast: "🍃",
  islands: "🐚",
};
