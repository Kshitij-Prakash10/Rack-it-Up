"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { MoreIcon } from "../icons";
import { MOBILE_MORE_ITEMS, MOBILE_PRIMARY_ITEMS, navItemText } from "./nav";
import { NAV_COPY } from "./navCopy";
import { AccountChip, NavGlyph } from "./Sidebar";

/**
 * Compact mobile bottom navigation bar: Home, Plan, Move, Explore, More.
 * `More` opens an accessible bottom sheet with Match, Dashboard, Seasons, Passport,
 * Packing, Account, Settings, and Trust. Accounts for safe-area-inset-bottom.
 */
export function MobileNav() {
  const pathname = usePathname();
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    sheetRef.current?.querySelector<HTMLElement>("a,button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        moreBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (pathname === "/" || pathname === "/welcome") return null;

  const copy = NAV_COPY[locale];
  const moreActive = MOBILE_MORE_ITEMS.some((i) => pathname === i.href);

  return (
    <>
      <nav
        aria-label={t.nav.main}
        className="fixed inset-x-0 bottom-0 z-[1050] border-t border-line bg-card/95 backdrop-blur-md lg:hidden print:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5 items-center px-1.5 py-1.5">
          {MOBILE_PRIMARY_ITEMS.map((item) => {
            const active = pathname === item.href;
            const { label } = navItemText(item.id, t, locale);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={`press flex flex-col items-center justify-center gap-0.5 rounded-[12px] px-1 py-1.5 text-[11px] font-bold transition-colors ${
                    active ? "bg-elevated text-metro" : "text-ink-soft hover:text-ink"
                  }`}
                >
                  <NavGlyph id={item.id} size={19} className={active ? "text-metro" : ""} />
                  <span className="max-w-full truncate leading-tight">{label}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              ref={moreBtnRef}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-more-sheet"
              aria-label={copy.moreMenu}
              className={`press flex w-full flex-col items-center justify-center gap-0.5 rounded-[12px] px-1 py-1.5 text-[11px] font-bold transition-colors ${
                open || moreActive ? "bg-elevated text-metro" : "text-ink-soft hover:text-ink"
              }`}
            >
              <MoreIcon size={19} className={open || moreActive ? "text-metro" : ""} />
              <span className="max-w-full truncate leading-tight">{copy.more}</span>
            </button>
          </li>
        </ul>
      </nav>

      {/* Accessible More bottom sheet */}
      <div
        className={`fixed inset-0 z-[1150] lg:hidden ${open ? "" : "pointer-events-none"}`}
        aria-hidden={!open}
      >
        <div
          className={`absolute inset-0 bg-[#0b1020]/55 backdrop-blur-xs transition-opacity duration-[var(--t-panel)] ${
            open ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setOpen(false)}
        />
        <div
          ref={sheetRef}
          id="mobile-more-sheet"
          role="dialog"
          aria-modal="true"
          aria-label={copy.moreMenu}
          inert={!open}
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 1rem)" }}
          className={`absolute inset-x-0 bottom-0 max-h-[82dvh] overflow-y-auto rounded-t-[24px] border-t border-line bg-card px-4 pt-3 shadow-2xl transition-transform duration-[var(--t-panel)] ease-out ${
            open ? "translate-y-0" : "translate-y-full"
          }`}
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" aria-hidden />
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-extrabold text-ink">{copy.moreMenu}</h2>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                moreBtnRef.current?.focus();
              }}
              aria-label={t.shell.closeMenu}
              className="press grid h-8 w-8 place-items-center rounded-[10px] border border-line bg-paper text-sm font-bold text-ink-soft hover:text-ink"
            >
              ✕
            </button>
          </div>

          <ul className="grid grid-cols-2 gap-2">
            {MOBILE_MORE_ITEMS.map((item) => {
              const active = pathname === item.href;
              const { label, hint } = navItemText(item.id, t, locale);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`press flex items-start gap-2.5 rounded-[14px] border p-3 transition-colors ${
                      active
                        ? "sj-nav-active"
                        : "border-line bg-paper/70 text-ink hover:border-metro/50 hover:bg-elevated"
                    }`}
                  >
                    <NavGlyph id={item.id} size={18} className={`mt-0.5 shrink-0 ${active ? "text-metro" : "text-ink-soft"}`} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold leading-snug">{label}</span>
                      {hint ? <span className="block truncate text-[11px] text-ink-soft">{hint}</span> : null}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 border-t border-line pt-3">
            <AccountChip compact={false} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      </div>
    </>
  );
}
