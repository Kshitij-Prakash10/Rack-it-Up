"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Theme } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { LogoMark } from "./Logo";
import { LanguagePicker, ThemeToggle } from "./Preferences";

const STOPS = ["explore", "plan", "move", "match", "account"] as const;
const DOT: Record<(typeof STOPS)[number], string> = {
  explore: "bg-[#e0569b]",
  plan: "bg-auto",
  move: "bg-metro",
  match: "bg-leaf",
  account: "bg-ink-soft",
};

export function Header({ theme }: { theme: Theme | null }) {
  const pathname = usePathname();
  const { t } = useI18n();
  return (
    <header className="sticky top-0 z-[1000] border-b border-line bg-paper/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 sm:flex-nowrap">
        <Link href="/" className="group flex items-center gap-2" aria-label={t.nav.home}>
          <span className="transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
            <LogoMark />
          </span>
          <span className="font-display text-[17px] font-extrabold leading-none tracking-tight sm:hidden lg:inline">
            SmartJourney<span className="text-metro"> AI</span>
          </span>
        </Link>

        <nav aria-label={t.nav.main} className="relative order-last -mx-1 flex w-full justify-center overflow-x-auto no-scrollbar sm:order-none sm:mx-0 sm:w-auto">
          <ol className="relative flex items-center gap-1 rounded-full border border-line bg-card/70 p-1 shadow-sm">
            {STOPS.map((s) => {
              const href = `/${s}`;
              const active = pathname === href || (s === "account" && (pathname === "/login" || pathname === "/signup"));
              return (
                <li key={s}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`press relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-bold transition-all duration-300 sm:text-sm ${
                      active ? "bg-ink text-paper shadow-[0_6px_16px_-6px_rgba(30,21,55,0.6)]" : "text-ink-soft hover:bg-metro-soft hover:text-metro"
                    }`}
                  >
                    <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${DOT[s]} ${active ? "sj-live-dot" : ""}`} />
                    {t.nav[s]}
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="flex items-center gap-1.5">
          <LanguagePicker />
          <ThemeToggle initial={theme} />
        </div>
      </div>
      {/* Reading progress: CSS scroll timeline, hidden where unsupported or with reduced motion. */}
      <div aria-hidden className="scroll-progress absolute inset-x-0 bottom-[-1px] h-[3px] bg-gradient-to-r from-metro via-[#e0569b] to-auto" />
    </header>
  );
}
