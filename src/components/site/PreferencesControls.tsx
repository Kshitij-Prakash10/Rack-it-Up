"use client";

import { usePreferences } from "./PreferencesProvider";

export function PreferencesControls() {
  const { locale, setLocale, isDark, toggleTheme, t } = usePreferences();
  return (
    <div className="flex items-center gap-1.5">
      <label className="sr-only" htmlFor="site-language">{t("language")}</label>
      <select
        id="site-language"
        value={locale}
        onChange={(event) => setLocale(event.target.value as typeof locale)}
        className="h-9 rounded-full border border-line bg-card px-2 text-xs font-semibold text-ink sm:text-sm"
      >
        <option value="en">EN</option>
        <option value="hi">हिंदी</option>
        <option value="hinglish">Hinglish</option>
      </select>
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? t("themeLight") : t("themeDark")}
        title={isDark ? t("themeLight") : t("themeDark")}
        className="grid h-9 w-9 place-items-center rounded-full border border-line bg-card text-ink transition-colors hover:border-metro hover:text-metro"
      >
        <span aria-hidden>{isDark ? "☀" : "☾"}</span>
      </button>
    </div>
  );
}
