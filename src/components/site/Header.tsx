"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "./Logo";

const STOPS = [
  { href: "/plan", label: "Plan" },
  { href: "/move", label: "Move" },
  { href: "/match", label: "Match" },
] as const;

export function Header() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-[1000] border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2" aria-label="SmartJourney AI home">
          <LogoMark />
          <span className="font-display hidden text-[17px] font-extrabold leading-none tracking-tight sm:inline">
            SmartJourney<span className="text-metro"> AI</span>
          </span>
        </Link>

        {/* Nav drawn as a transit line: Plan → Move → Match */}
        <nav aria-label="Main" className="relative">
          <div aria-hidden className="absolute left-4 right-4 top-1/2 h-[3px] -translate-y-1/2 rounded bg-metro/25" />
          <ol className="relative flex items-center gap-1.5 sm:gap-3">
            {STOPS.map((s) => {
              const active = pathname?.startsWith(s.href);
              return (
                <li key={s.href}>
                  <Link
                    href={s.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-1.5 rounded-full border-2 px-2.5 py-1 text-[13px] font-semibold sm:px-3 sm:text-sm transition-colors ${
                      active ? "border-ink bg-auto text-ink" : "border-metro/30 bg-paper text-ink-soft hover:border-metro hover:text-metro"
                    }`}
                  >
                    <span aria-hidden className={`h-2 w-2 rounded-full ${active ? "bg-ink" : "bg-metro/50"}`} />
                    {s.label}
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </header>
  );
}
