/** Every section of the site, as shown in the left sidebar. `key` picks a translated label from t.nav when one exists. */
export interface NavItem {
  href: string;
  label: string;
  emoji: string;
  key?: "explore" | "plan" | "move" | "match" | "account";
  hint?: string;
}

export const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Start",
    items: [
      { href: "/", label: "Home", emoji: "🏠" },
      { href: "/dashboard", label: "My dashboard", emoji: "📊", hint: "Your trips & stats" },
      { href: "/welcome", label: "About SmartJourney", emoji: "✨", hint: "What we do & why" },
    ],
  },
  {
    title: "Travel tools",
    items: [
      { href: "/plan", label: "Plan", emoji: "📝", key: "plan", hint: "One sentence → days" },
      { href: "/move", label: "Move", emoji: "🚇", key: "move", hint: "Rides ranked" },
      { href: "/match", label: "Match", emoji: "🤝", key: "match", hint: "Split the fare" },
    ],
  },
  {
    title: "Discover India",
    items: [
      { href: "/explore", label: "Explore India", emoji: "🗺️", key: "explore", hint: "36 states & UTs" },
      { href: "/seasons", label: "Season finder", emoji: "🌦️", hint: "Where to go when" },
      { href: "/passport", label: "Travel passport", emoji: "🛂", hint: "Collect stamps" },
      { href: "/packing", label: "Packing list", emoji: "🎒", hint: "Smart checklist" },
    ],
  },
  {
    title: "Play",
    items: [
      { href: "/explore?tab=swipe", label: "Swipe cities", emoji: "💘" },
      { href: "/explore?tab=spin", label: "Spin the wheel", emoji: "🎡" },
      { href: "/explore?tab=quiz", label: "State quiz", emoji: "🧠" },
    ],
  },
  {
    title: "You",
    items: [{ href: "/settings", label: "Settings", emoji: "⚙️", hint: "Theme, language, data" }],
  },
];

/** Readable name of a page, for the back bar ("Back to Home"). */
export function pageLabel(pathname: string): string {
  for (const g of NAV_GROUPS) for (const i of g.items) if (i.href === pathname) return i.label;
  if (pathname === "/account") return "Account";
  if (pathname === "/settings") return "Settings";
  if (pathname === "/login") return "Sign in";
  if (pathname === "/signup") return "Create account";
  return "";
}
