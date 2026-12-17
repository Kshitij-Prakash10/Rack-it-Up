/** Supported UI languages and the cookies that remember the user's choices. Safe to import anywhere. */
export const LOCALES = ["en", "hi", "kn", "ta", "te", "mr"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Names shown in the language picker, each in its own script. */
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", hi: "हिन्दी", kn: "ಕನ್ನಡ", ta: "தமிழ்", te: "తెలుగు", mr: "मराठी" };

export const LOCALE_COOKIE = "sj-lang";
export const THEME_COOKIE = "sj-theme";

export type Theme = "light" | "dark";

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

export function isTheme(v: unknown): v is Theme {
  return v === "light" || v === "dark";
}

/** One year, in seconds. */
export const PREF_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** The page colour of each theme (--sj-paper in globals.css), for the browser bar on phones. */
export const THEME_COLOR: Record<Theme, string> = { light: "#eff4fd", dark: "#080c1d" };
