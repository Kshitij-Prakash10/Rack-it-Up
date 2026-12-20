"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/client";
import { isBoolean, useStored } from "../explore/useStored";
import {
  AccountIcon,
  DashboardIcon,
  ExploreIcon,
  HomeIcon,
  MetroIcon,
  PackingIcon,
  PassportIcon,
  PlanIcon,
  SettingsIcon,
  ShieldIcon,
  SplitIcon,
  SunIcon,
} from "../icons";
import { NAV_GROUPS, navItemText, type NavItemId } from "./nav";
import { NAV_COPY } from "./navCopy";
import { useSession } from "./SessionProvider";

const FALSE = false;

function initials(name: string) {
  return name.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("") || "?";
}

export function NavGlyph({ id, size = 18, className = "" }: { id: NavItemId; size?: number; className?: string }) {
  switch (id) {
    case "home":
      return <HomeIcon size={size} className={className} />;
    case "plan":
      return <PlanIcon size={size} className={className} />;
    case "move":
      return <MetroIcon size={size} className={className} />;
    case "match":
      return <SplitIcon size={size} className={className} />;
    case "explore":
      return <ExploreIcon size={size} className={className} />;
    case "seasons":
      return <SunIcon size={size} className={className} />;
    case "passport":
      return <PassportIcon size={size} className={className} />;
    case "packing":
      return <PackingIcon size={size} className={className} />;
    case "dashboard":
      return <DashboardIcon size={size} className={className} />;
    case "account":
      return <AccountIcon size={size} className={className} />;
    case "settings":
      return <SettingsIcon size={size} className={className} />;
    case "trust":
      return <ShieldIcon size={size} className={className} />;
  }
}

/** The account chip at the bottom of the sidebar: who you are, or how to sign in. */
export function AccountChip({ compact, onNavigate }: { compact: boolean; onNavigate?: () => void }) {
  const { me, syncing } = useSession();
  const { t } = useI18n();
  const sh = t.shell;
  if (me?.signedIn && me.user) {
    const name = me.user.displayName ?? me.user.username;
    return (
      <Link
        href="/account"
        onClick={onNavigate}
        className="press flex items-center gap-2.5 rounded-[14px] border border-line bg-card p-2 transition-colors hover:border-metro/60"
        title={name}
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] sj-cta-primary font-display text-sm font-extrabold text-white">
          {initials(name)}
        </span>
        {compact ? null : (
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold text-ink">{name}</span>
            <span className="block truncate text-[11px] text-ink-soft">
              {syncing ? sh.syncing : me.user.provider === "google" ? sh.googleSynced : sh.accountSynced}
            </span>
          </span>
        )}
      </Link>
    );
  }
  return compact ? (
    <Link
      href="/login"
      onClick={onNavigate}
      className="press grid h-10 w-10 place-items-center rounded-[12px] border border-line bg-elevated text-ink hover:border-metro hover:text-metro"
      title={sh.signIn}
      aria-label={sh.signIn}
    >
      <AccountIcon size={18} />
    </Link>
  ) : (
    <div className="grid grid-cols-2 gap-1.5">
      <Link
        href="/login"
        onClick={onNavigate}
        className="press rounded-[12px] border border-line bg-card px-2 py-2 text-center text-xs font-bold text-ink transition-colors hover:border-metro hover:text-metro"
      >
        {sh.signIn}
      </Link>
      <Link
        href="/signup"
        onClick={onNavigate}
        className="press sj-cta-primary rounded-[12px] px-2 py-2 text-center text-xs font-bold text-white"
      >
        {sh.register}
      </Link>
    </div>
  );
}

/** All sections of the site in 3 clear groups. `drawer` renders the mobile drawer version (always expanded). */
export function SidebarNav({ drawer = false, onNavigate }: { drawer?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { t, locale } = useI18n();
  const [stored, setCollapsed] = useStored("sj_nav_collapsed", FALSE, isBoolean);
  const collapsed = !drawer && stored;
  const copy = NAV_COPY[locale];

  return (
    <div className="flex h-full flex-col gap-4">
      <nav aria-label={t.nav.main} className="no-scrollbar flex-1 space-y-5 overflow-y-auto pr-1">
        {NAV_GROUPS.map((g) => (
          <div key={g.id}>
            {collapsed ? (
              <div aria-hidden className="mx-3 mb-2 h-px bg-line" />
            ) : (
              <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">
                {copy[g.id]}
              </p>
            )}
            <ul className="space-y-1">
              {g.items.map((item) => {
                const active = pathname === item.href;
                const { label, hint } = navItemText(item.id, t, locale);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? label : undefined}
                      className={`group press relative flex items-center gap-3 rounded-[12px] px-3 py-2 text-sm font-semibold transition-colors ${
                        active
                          ? "sj-nav-active"
                          : "border border-transparent text-ink hover:bg-elevated hover:text-metro"
                      } ${collapsed ? "justify-center px-0" : ""}`}
                    >
                      {active ? (
                        <span
                          aria-hidden
                          className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-metro"
                        />
                      ) : null}
                      <NavGlyph
                        id={item.id}
                        size={18}
                        className={active ? "text-metro" : "text-ink-soft transition-colors group-hover:text-metro"}
                      />
                      {collapsed ? (
                        <span className="sr-only">{label}</span>
                      ) : (
                        <span className="min-w-0 flex-1">
                          <span className="block truncate leading-snug">{label}</span>
                          {hint ? (
                            <span className={`block truncate text-[11px] font-medium ${active ? "text-ink-soft" : "text-ink-soft/85"}`}>
                              {hint}
                            </span>
                          ) : null}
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
            className="press flex w-full items-center justify-center gap-2 rounded-[12px] py-1.5 text-xs font-bold text-ink-soft transition-colors hover:bg-elevated hover:text-metro"
          >
            <span aria-hidden className={`transition-transform ${collapsed ? "rotate-180" : ""}`}>«</span>
            {collapsed ? null : t.shell.collapseShort}
          </button>
        )}
      </div>
    </div>
  );
}

/** Desktop sidebar: sticky under the header, collapsible to icons. */
export function Sidebar() {
  const [collapsed] = useStored("sj_nav_collapsed", FALSE, isBoolean);
  const pathname = usePathname();
  if (pathname === "/" || pathname === "/welcome") return null;
  return (
    <div className={`hidden shrink-0 border-r border-line bg-card/60 backdrop-blur-xs transition-[width] duration-[var(--t-panel)] lg:block ${collapsed ? "w-[74px]" : "w-[248px]"}`}>
      <aside className="sticky top-[61px] h-[calc(100dvh-61px)] px-3 py-5">
        <SidebarNav />
      </aside>
    </div>
  );
}
