import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { TRUST_COPY } from "../trust/copy";
import { NAV_COPY } from "./navCopy";

export type NavItemId =
  | "home"
  | "plan"
  | "move"
  | "match"
  | "explore"
  | "seasons"
  | "passport"
  | "packing"
  | "dashboard"
  | "account"
  | "settings"
  | "trust";

export type NavGroupId = "journey" | "discovery" | "personal";

export interface NavItem {
  href: string;
  id: NavItemId;
}

export const NAV_GROUPS: { id: NavGroupId; items: NavItem[] }[] = [
  {
    id: "journey",
    items: [
      { href: "/home", id: "home" },
      { href: "/plan", id: "plan" },
      { href: "/move", id: "move" },
      { href: "/match", id: "match" },
    ],
  },
  {
    id: "discovery",
    items: [
      { href: "/explore", id: "explore" },
      { href: "/seasons", id: "seasons" },
      { href: "/passport", id: "passport" },
      { href: "/packing", id: "packing" },
    ],
  },
  {
    id: "personal",
    items: [
      { href: "/dashboard", id: "dashboard" },
      { href: "/account", id: "account" },
      { href: "/settings", id: "settings" },
      { href: "/trust", id: "trust" },
    ],
  },
];

export const MOBILE_PRIMARY_ITEMS: NavItem[] = [
  { href: "/home", id: "home" },
  { href: "/plan", id: "plan" },
  { href: "/move", id: "move" },
  { href: "/explore", id: "explore" },
];

export const MOBILE_MORE_ITEMS: NavItem[] = [
  { href: "/match", id: "match" },
  { href: "/dashboard", id: "dashboard" },
  { href: "/seasons", id: "seasons" },
  { href: "/passport", id: "passport" },
  { href: "/packing", id: "packing" },
  { href: "/account", id: "account" },
  { href: "/settings", id: "settings" },
  { href: "/trust", id: "trust" },
];

export function navItemText(id: NavItemId, t: Messages, locale: Locale): { label: string; hint: string } {
  if (id === "account") {
    return { label: t.shell.pages.account, hint: NAV_COPY[locale].accountHint };
  }
  if (id === "trust") {
    return { label: NAV_COPY[locale].trustLabel, hint: NAV_COPY[locale].trustHint };
  }
  return t.shell.items[id];
}

/** Readable name of a page in the UI language, for the back bar and header. */
export function pageLabel(pathname: string, t: Messages, locale: Locale = "en"): string {
  for (const g of NAV_GROUPS) {
    for (const i of g.items) {
      if (i.href === pathname) return navItemText(i.id, t, locale).label;
    }
  }
  if (pathname === "/trust") return TRUST_COPY[locale].title;
  if (pathname === "/account") return t.shell.pages.account;
  if (pathname === "/settings") return t.shell.pages.settings;
  if (pathname === "/login") return t.shell.pages.login;
  if (pathname === "/signup") return t.shell.pages.signup;
  return "";
}
