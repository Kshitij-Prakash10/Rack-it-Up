import type { Messages } from "@/i18n/messages";

/** Every section of the site, as shown in the left sidebar. `id` picks the translated label and hint from t.shell.items. */
type ItemId = keyof Messages["shell"]["items"];

export interface NavItem {
  href: string;
  id: ItemId;
  emoji: string;
}

export const NAV_GROUPS: { id: keyof Messages["shell"]["groups"]; items: NavItem[] }[] = [
  {
    id: "start",
    items: [
      { href: "/home", id: "home", emoji: "🏠" },
      { href: "/dashboard", id: "dashboard", emoji: "📊" },
      { href: "/", id: "about", emoji: "✨" },
    ],
  },
  {
    id: "tools",
    items: [
      { href: "/plan", id: "plan", emoji: "📝" },
      { href: "/move", id: "move", emoji: "🚇" },
      { href: "/match", id: "match", emoji: "🤝" },
    ],
  },
  {
    id: "discover",
    items: [
      { href: "/explore", id: "explore", emoji: "🗺️" },
      { href: "/seasons", id: "seasons", emoji: "🌦️" },
      { href: "/passport", id: "passport", emoji: "🛂" },
      { href: "/packing", id: "packing", emoji: "🎒" },
    ],
  },
  {
    id: "play",
    items: [
      { href: "/explore?tab=swipe", id: "swipe", emoji: "💘" },
      { href: "/explore?tab=spin", id: "spin", emoji: "🎡" },
      { href: "/explore?tab=quiz", id: "quiz", emoji: "🧠" },
    ],
  },
  {
    id: "you",
    items: [{ href: "/settings", id: "settings", emoji: "⚙️" }],
  },
];

/** Readable name of a page in the UI language, for the back bar and header. */
export function pageLabel(pathname: string, t: Messages): string {
  for (const g of NAV_GROUPS) for (const i of g.items) if (i.href === pathname) return t.shell.items[i.id].label;
  if (pathname === "/account") return t.shell.pages.account;
  if (pathname === "/settings") return t.shell.pages.settings;
  if (pathname === "/login") return t.shell.pages.login;
  if (pathname === "/signup") return t.shell.pages.signup;
  return "";
}
