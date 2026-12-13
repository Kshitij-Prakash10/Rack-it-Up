"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "./Logo";
import { PreferencesControls } from "./PreferencesControls";
import { usePreferences } from "./PreferencesProvider";

const STOPS = [
  { href: "/plan", key: "plan" },
  { href: "/move", key: "move" },
  { href: "/match", key: "match" },
] as const;

export function Header({ isSignedIn = false }: { isSignedIn?: boolean }) {
  const pathname = usePathname();
  const { t } = usePreferences();
  return (
    <header className="sticky top-0 z-[1000] border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label={t("brand") + " home"}>
          <LogoMark />
          <span className="font-display hidden text-[17px] font-extrabold leading-none tracking-tight sm:inline">
            SmartJourney<span className="text-metro"> AI</span>
          </span>
        </Link>

        <nav aria-label="Main" className="relative">
          <div aria-hidden className="absolute left-4 right-4 top-1/2 h-[3px] -translate-y-1/2 rounded bg-metro/25" />
          <ol className="relative flex items-center gap-1 sm:gap-2">
            {STOPS.map((stop) => {
              const active = pathname?.startsWith(stop.href);
              return (
                <li key={stop.href}>
                  <Link
                    href={stop.href}
                    aria-current={active ? "page" : undefined}
                    className={"flex items-center gap-1 rounded-full border-2 px-2 py-1 text-xs font-semibold transition-colors sm:gap-1.5 sm:px-3 sm:text-sm " + (
                      active ? "border-ink bg-auto text-ink" : "border-metro/30 bg-paper text-ink-soft hover:border-metro hover:text-metro"
                    )}
                  >
                    <span aria-hidden className={"h-2 w-2 rounded-full " + (active ? "bg-ink" : "bg-metro/50")} />
                    {t(stop.key)}
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <PreferencesControls />
          <Link
            href={isSignedIn ? "/saved" : "/login"}
            className="rounded-full border border-line bg-card px-2.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-metro hover:text-metro sm:px-3 sm:text-sm"
          >
            <span className="sm:hidden">{isSignedIn ? "Saved" : "Account"}</span>
            <span className="hidden sm:inline">{isSignedIn ? t("savedTrips") : t("signIn")}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
