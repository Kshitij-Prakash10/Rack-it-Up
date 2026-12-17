"use client";

import { useRouter } from "next/navigation";
import { useSyncExternalStore, useTransition } from "react";
import { isLocale, isTheme, LOCALE_COOKIE, LOCALE_NAMES, LOCALES, PREF_COOKIE_MAX_AGE, THEME_COOKIE, type Theme } from "@/i18n/config";
import { useI18n } from "@/i18n/client";

export const THEME_EVENT = "sj-theme-change";

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=${PREF_COOKIE_MAX_AGE}; samesite=lax`;
}

/** The theme on screen: the user's pick if any, else the device setting. */
function readTheme(): Theme {
  const picked = document.documentElement.dataset.theme;
  if (isTheme(picked)) return picked;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function subscribe(onChange: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", onChange);
  window.addEventListener(THEME_EVENT, onChange);
  return () => {
    mq.removeEventListener("change", onChange);
    window.removeEventListener(THEME_EVENT, onChange);
  };
}

export function ThemeToggle({ initial }: { initial: Theme | null }) {
  const { t } = useI18n();
  const theme = useSyncExternalStore(subscribe, readTheme, () => initial ?? "light");
  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => {
        document.documentElement.dataset.theme = next;
        setCookie(THEME_COOKIE, next);
        window.dispatchEvent(new Event(THEME_EVENT));
      }}
      aria-label={next === "dark" ? t.prefs.toDark : t.prefs.toLight}
      title={next === "dark" ? t.prefs.toDark : t.prefs.toLight}
      className="theme-toggle grid h-9 w-9 place-items-center rounded-full border-2 border-metro/30 bg-paper text-ink-soft transition-colors hover:border-metro hover:text-metro"
    >
      {/* The lamp is lit at night: a streetlight, not a sun/moon cliché */}
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
        <path d="M8 21V7a4 4 0 0 1 4-4h3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M13 5h6l-1.5 3h-3z" fill={theme === "dark" ? "var(--color-auto)" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        {theme === "dark" ? <path d="M14 10.5l-1 2M16 10.5v2.2M18 10.5l1 2" stroke="var(--color-auto)" strokeWidth="1.6" strokeLinecap="round" /> : null}
        <path d="M5 21h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );
}

export function LanguagePicker() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{t.prefs.language}</span>
      <select
        value={locale}
        aria-busy={pending}
        onChange={(e) => {
          const v = e.target.value;
          if (!isLocale(v)) return;
          setCookie(LOCALE_COOKIE, v);
          document.documentElement.lang = v;
          // Re-render server components in the new language; client state (a plan on screen) is kept.
          startTransition(() => router.refresh());
        }}
        className="h-9 appearance-none rounded-full border-2 border-metro/30 bg-paper pl-3 pr-7 text-[13px] font-semibold text-ink-soft transition-colors hover:border-metro hover:text-metro sm:text-sm"
      >
        {LOCALES.map((l) => (
          <option key={l} value={l} lang={l}>
            {LOCALE_NAMES[l]}
          </option>
        ))}
      </select>
      <span aria-hidden className="pointer-events-none absolute right-2.5 text-xs text-ink-soft">
        ▾
      </span>
    </label>
  );
}
