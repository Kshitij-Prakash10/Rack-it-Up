"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Theme } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { LogoMark } from "./Logo";
import { pageLabel } from "./nav";
import { LanguagePicker, ThemeToggle } from "./Preferences";
import { SidebarNav } from "./Sidebar";

export function Header({ theme }: { theme: Theme | null }) {
  const pathname = usePathname();
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>("a,button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  // The landing page (/) has its own top bar.
  if (pathname === "/" || pathname === "/welcome") return null;
  const here = pageLabel(pathname, t, locale);

  return (
    <>
    <header className="sticky top-0 z-[1000] border-b border-line bg-paper/85 backdrop-blur-md">
      <div className="flex h-[60px] items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            ref={menuButton}
            type="button"
            onClick={() => setOpen(true)}
            aria-label={t.shell.openMenu}
            aria-expanded={open}
            aria-controls="mobile-nav"
            className="press grid h-9 w-9 shrink-0 place-items-center rounded-[12px] border border-line bg-card lg:hidden"
          >
            <span aria-hidden className="flex flex-col gap-[3px]">
              <span className="block h-0.5 w-4 rounded bg-ink" />
              <span className="block h-0.5 w-3 rounded bg-ink" />
              <span className="block h-0.5 w-4 rounded bg-ink" />
            </span>
          </button>
          <Link href="/home" className="group flex items-center gap-2" aria-label={t.nav.home}>
            <span className="transition-transform duration-[var(--t-panel)] group-hover:-rotate-6 group-hover:scale-105">
              <LogoMark />
            </span>
            <span className="hidden font-display text-[17px] font-extrabold leading-none tracking-tight min-[400px]:inline">
              SmartJourney<span className="text-metro"> AI</span>
            </span>
          </Link>
          {here ? <span className="hidden truncate rounded-full bg-elevated px-2.5 py-1 text-xs font-bold text-metro md:inline">{here}</span> : null}
        </div>

        <div className="flex items-center gap-1.5">
          <LanguagePicker />
          <ThemeToggle initial={theme} />
        </div>
      </div>
      {/* Reading progress: CSS scroll timeline, hidden where unsupported or with reduced motion. */}
      <div aria-hidden className="scroll-progress absolute inset-x-0 bottom-[-1px] h-[2px] bg-gradient-to-r from-metro via-teal to-auto" />
    </header>

      {/* Mobile drawer (outside the header: its backdrop-filter would trap a fixed child) */}
      <div className={`fixed inset-0 z-[1100] lg:hidden ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
        <div className={`absolute inset-0 bg-[#0f0b1a]/55 backdrop-blur-sm transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} onClick={() => setOpen(false)} />
        <div
          ref={panel}
          id="mobile-nav"
          role="dialog"
          aria-modal="true"
          aria-label={t.shell.menu}
          inert={!open}
          className={`absolute inset-y-0 left-0 flex w-[86%] max-w-[320px] flex-col bg-paper p-4 shadow-2xl transition-transform duration-300 ease-out ${open ? "translate-x-0" : "-translate-x-full"}`}
        >
          <div className="mb-4 flex items-center justify-between">
            <span className="flex items-center gap-2 font-display text-lg font-extrabold">
              <LogoMark /> {t.shell.menu}
            </span>
            <button type="button" onClick={() => setOpen(false)} aria-label={t.shell.closeMenu} className="press grid h-9 w-9 place-items-center rounded-xl border border-line text-lg">
              ✕
            </button>
          </div>
          <div className="min-h-0 flex-1">
            <SidebarNav drawer onNavigate={() => setOpen(false)} />
          </div>
        </div>
      </div>
    </>
  );
}
