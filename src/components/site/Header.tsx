"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ViewTransition } from "react";
import type { Theme } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { AutoRickshaw } from "../travel/RouteRibbon";
import { LogoMark } from "./Logo";
import { LanguagePicker, ThemeToggle } from "./Preferences";

const STOPS = ["account", "plan", "move", "match", "explore"] as const;

function stopIndex(pathname: string): number {
  if (pathname === "/" || pathname === "/signup" || pathname === "/account") return 0;
  if (pathname === "/plan") return 1;
  if (pathname === "/move") return 2;
  if (pathname === "/match") return 3;
  if (pathname === "/explore" || pathname === "/seasons" || pathname === "/packing") return 4;
  return -1;
}

export function Header({ theme }: { theme: Theme | null }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const currentIdx = stopIndex(pathname);
  return (
    <header className="sticky top-0 z-[1000] border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 sm:flex-nowrap">
        <Link href="/home" transitionTypes={["nav-back"]} className="flex items-center gap-2" aria-label={t.nav.home}>
          <LogoMark />
          <span className="font-display text-[17px] font-extrabold leading-none tracking-tight sm:hidden md:inline">
            SmartJourney<span className="text-metro"> AI</span>
          </span>
        </Link>

        {/* Keep the transit links and account accessible on narrow screens. */}
        <nav aria-label={t.nav.main} className="relative order-last flex w-full justify-center sm:order-none sm:w-auto">
          <div className="relative">
            <div aria-hidden className="absolute left-4 right-4 top-1/2 h-[3px] -translate-y-1/2 rounded bg-metro/25" />
            <ol className="relative flex flex-wrap items-center justify-center gap-1.5 sm:gap-3">
              {STOPS.map((s, idx) => {
                const href = `/${s}`;
                const active = idx === currentIdx;
                const dir = currentIdx >= 0 && idx < currentIdx ? "nav-back" : "nav-forward";
                return (
                  <li key={s}>
                    <Link
                      href={href}
                      transitionTypes={[dir]}
                      aria-current={active ? "page" : undefined}
                      className={`relative isolate flex items-center gap-1.5 rounded-full border-2 px-2.5 py-1 text-[13px] font-semibold transition-colors sm:px-3 sm:text-sm ${
                        active ? "border-ink text-on-auto" : "border-metro/30 bg-paper text-ink-soft hover:border-metro hover:text-metro"
                      }`}
                    >
                      {active ? (
                        <ViewTransition name="nav-active" share="nav-pill" default="none">
                          <span aria-hidden className="absolute inset-0 -z-10 rounded-full bg-auto" />
                        </ViewTransition>
                      ) : null}
                      <span aria-hidden className={`hidden h-2 w-2 shrink-0 rounded-full sm:inline-block ${active ? "bg-on-auto" : "bg-metro/50"}`} />
                      {t.nav[s]}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        </nav>

        <div className="flex items-center gap-1.5">
          <LanguagePicker />
          <ThemeToggle initial={theme} />
        </div>
      </div>
      {/* Reading progress: an auto drives along the header's edge as the page scrolls (CSS only). */}
      <div aria-hidden className="sj-progress pointer-events-none absolute inset-x-0 -bottom-px">
        <span className="sj-progress-road absolute inset-x-0 bottom-0 h-[3px] origin-left bg-auto" />
        <span className="sj-progress-auto absolute bottom-[1px] left-0">
          <svg viewBox="-20 -24 40 32" className="block h-[18px] w-[23px]"><AutoRickshaw /></svg>
        </span>
      </div>
    </header>
  );
}
