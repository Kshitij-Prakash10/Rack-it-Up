"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/client";
import { isBoolean, useStored } from "../explore/useStored";
import { NavIcon } from "../icons";
import { NAV_GROUPS } from "./nav";
import { useSession } from "./SessionProvider";

const FALSE = false;

function initials(name: string) {
  return name.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("") || "?";
}

/** The account chip at the bottom of the sidebar: who you are, or how to sign in. */
function AccountChip({ compact, onNavigate }: { compact: boolean; onNavigate?: () => void }) {
  const { me, syncing } = useSession();
  const { t } = useI18n();
  const sh = t.shell;
  if (me?.signedIn && me.user) {
    const name = me.user.displayName ?? me.user.username;
    return (
      <Link href="/account" onClick={onNavigate} className="press flex items-center gap-2.5 rounded-2xl border border-line bg-card p-2 hover:border-ink" title={name}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-metro font-display text-sm font-extrabold text-white">{initials(name)}</span>
        {compact ? null : (
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold">{name}</span>
            <span className="block truncate text-[11px] text-ink-soft">{syncing ? sh.syncing : me.user.provider === "google" ? sh.googleSynced : sh.accountSynced}</span>
          </span>
        )}
      </Link>
    );
  }
  return compact ? (
    <Link href="/login" onClick={onNavigate} className="press grid h-11 w-11 place-items-center rounded-2xl bg-ink text-lg text-paper" title={sh.signIn} aria-label={sh.signIn}>
      👤
    </Link>
  ) : (
    <div className="grid grid-cols-2 gap-1.5">
      <Link href="/login" onClick={onNavigate} className="press rounded-xl border border-line bg-card px-2 py-2 text-center text-xs font-bold hover:border-ink">{sh.signIn}</Link>
      <Link href="/signup" onClick={onNavigate} className="press rounded-xl bg-ink px-2 py-2 text-center text-xs font-bold text-paper">{sh.register}</Link>
    </div>
  );
}

/** All sections of the site in one left column. `drawer` renders the mobile version (always expanded). */
export function SidebarNav({ drawer = false, onNavigate }: { drawer?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const [stored, setCollapsed] = useStored("sj_nav_collapsed", FALSE, isBoolean);
  const collapsed = !drawer && stored;

  return (
    <div className="flex h-full flex-col gap-4">
      <nav aria-label={t.nav.main} className="no-scrollbar flex-1 space-y-4 overflow-y-auto pr-1">
        {NAV_GROUPS.map((g) => (
          <div key={g.id}>
            {collapsed ? <div aria-hidden className="mx-3 mb-2 h-px bg-line" /> : <p className="mb-1.5 px-3 text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink-soft">{t.shell.groups[g.id]}</p>}
            <ul className="space-y-0.5">
              {g.items.map((item) => {
                const active = !item.href.includes("?") && (pathname === item.href || (item.href === "/dashboard" && pathname === "/account"));
                const label = t.shell.items[item.id].label;
                const hint = t.shell.items[item.id].hint;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? label : undefined}
                      className={`group press relative flex items-center gap-3 rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors ${
                        active ? "bg-ink text-paper shadow-[0_8px_20px_-10px_rgba(30,21,55,0.7)]" : "text-ink hover:bg-metro-soft hover:text-metro"
                      } ${collapsed ? "justify-center px-0" : ""}`}
                    >
                      {active ? <span aria-hidden className="absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-auto" /> : null}
                      <NavIcon id={item.id} size={19} className={`transition-transform duration-200 group-hover:scale-110 ${active ? "text-paper" : "text-ink-soft group-hover:text-metro"}`} />
                      {collapsed ? <span className="sr-only">{label}</span> : (
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{label}</span>
                          {hint ? <span className={`block truncate text-[11px] font-medium ${active ? "opacity-70" : "text-ink-soft"}`}>{hint}</span> : null}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-3 border-t border-line pt-3">
        <AccountChip compact={collapsed} onNavigate={onNavigate} />
        {drawer ? null : (
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? t.shell.expand : t.shell.collapse}
            aria-expanded={!collapsed}
            className="press flex w-full items-center justify-center gap-2 rounded-xl py-1.5 text-xs font-bold text-ink-soft hover:bg-metro-soft hover:text-metro"
          >
            <span aria-hidden className={`transition-transform ${collapsed ? "rotate-180" : ""}`}>«</span>
            {collapsed ? null : t.shell.collapseShort}
          </button>
        )}
        {collapsed ? null : <p className="px-2 text-center text-[11px] font-semibold text-ink-soft">{t.shell.madeWith} <span aria-hidden className="text-metro">♥</span> {t.shell.by} <span className="text-gradient font-extrabold">Team SuperNova</span></p>}
      </div>
    </div>
  );
}

/** Desktop sidebar: sticky under the header, collapsible to icons. */
export function Sidebar() {
  const [collapsed] = useStored("sj_nav_collapsed", FALSE, isBoolean);
  const pathname = usePathname();
  if (pathname === "/" || pathname === "/welcome") return null;
  // The outer column stretches the full page height (border + tint); the inner panel stays in view while scrolling.
  return (
    <div className={`hidden shrink-0 border-r border-line bg-card/50 transition-[width] duration-300 lg:block ${collapsed ? "w-[76px]" : "w-[248px]"}`}>
      <aside className="sticky top-[61px] h-[calc(100dvh-61px)] px-3 py-5">
        <SidebarNav />
      </aside>
    </div>
  );
}
