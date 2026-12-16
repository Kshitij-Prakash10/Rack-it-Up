/** Explore modes, shared by the server page (?tab= parsing) and the client shell. */
export const TABS = ["atlas", "swipe", "spin", "quiz", "bucket"] as const;
export type Tab = (typeof TABS)[number];

export function parseTab(v: string | undefined): Tab {
  return (TABS as readonly string[]).includes(v ?? "") ? (v as Tab) : "atlas";
}
