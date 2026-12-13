"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { getInitials } from "@/components/auth/authStore";
import { LogoMark } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

const STOPS = [
  { href: "/plan", label: "Plan" },
  { href: "/move", label: "Move" },
  { href: "/match", label: "Match" },
] as const;

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready, logout } = useAuth();

  const isAuthRoute = pathname === "/login" || pathname === "/signup";
  const isUnauthHome = pathname === "/" && (!ready || !user);

  function handleLogout() {
    logout();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-[1000] border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2" aria-label="SmartJourney AI home">
          <LogoMark />
          <span className="font-display hidden text-[17px] font-extrabold leading-none tracking-tight sm:inline">
            SmartJourney<span className="text-metro"> AI</span>
          </span>
        </Link>

        {isAuthRoute || isUnauthHome ? (
          <div className="flex items-center gap-2">
            {isUnauthHome && (
              <a
                href="#how-it-works"
                className="hidden rounded-full px-3 py-1.5 text-sm font-semibold text-ink-soft transition-colors hover:text-ink sm:inline-flex"
              >
                How it works
              </a>
            )}
            <ThemeToggle />
            <Link
              href="/login"
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors sm:text-sm ${
                pathname === "/login"
                  ? "bg-ink text-white"
                  : "border border-line bg-card text-ink hover:border-ink"
              }`}
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors sm:text-sm ${
                pathname === "/signup"
                  ? "bg-metro text-white"
                  : "bg-metro text-white hover:bg-ink"
              }`}
            >
              Sign up
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-2 sm:gap-3">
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
                        className={`flex items-center gap-1.5 rounded-full border-2 px-2.5 py-1 text-[13px] font-semibold transition-colors sm:px-3 sm:text-sm ${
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

            <ThemeToggle />

            {ready && user ? (
              <div className="flex items-center gap-1.5 border-l border-line pl-2 sm:gap-2 sm:pl-3">
                <span
                  title={user.name}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-extrabold text-auto"
                >
                  {getInitials(user.name)}
                </span>
                <span className="hidden max-w-[96px] truncate text-xs font-bold text-ink md:inline">
                  {user.name.split(/\s+/)[0]}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-full border border-line bg-card px-2.5 py-1 text-xs font-semibold text-ink-soft transition-colors hover:border-signal/40 hover:bg-signal-soft hover:text-signal"
                >
                  Log out
                </button>
              </div>
            ) : ready ? (
              <Link
                href="/login"
                className="rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-metro"
              >
                Log in
              </Link>
            ) : null}
          </div>
        )}
      </div>
    </header>
  );
}
