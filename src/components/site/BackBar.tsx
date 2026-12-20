"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useI18n } from "@/i18n/client";
import { pageLabel } from "./nav";

/** How many pages this tab has opened inside the app (so Back never leaves the site). */
let depth = 0;

/** "← Back" on every page except Home: goes to the previous in-app page, or Home if you landed here directly. */
export function BackBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { t, locale } = useI18n();
  useEffect(() => {
    depth += 1;
  }, [pathname]);
  if (pathname === "/" || pathname === "/welcome" || pathname === "/home") return null;
  const here = pageLabel(pathname, t, locale);

  return (
    <div className="mb-5 flex items-center gap-3">
      <button
        type="button"
        onClick={() => (depth > 1 ? router.back() : router.push("/home"))}
        className="press group inline-flex items-center gap-2 rounded-[12px] border border-line bg-card px-3.5 py-1.5 text-sm font-bold text-ink shadow-xs transition-colors hover:border-metro/60 hover:text-metro"
      >
        <span aria-hidden className="transition-transform group-hover:-translate-x-0.5">←</span>
        {t.shell.back}
      </button>
      <nav aria-label={t.shell.breadcrumb} className="min-w-0 truncate text-xs font-semibold text-ink-soft">
        <Link href="/home" className="hover:text-metro">{t.shell.home}</Link>
        {here ? (
          <>
            <span aria-hidden className="mx-1.5">/</span>
            <span aria-current="page" className="text-ink">{here}</span>
          </>
        ) : null}
      </nav>
    </div>
  );
}
