"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/client";

/** The three modules as a line map: the footer's top edge is the Plan → Move → Match route. */
function RouteEdge() {
  return (
    <div aria-hidden className="relative flex h-[5px]">
      <span className="flex-1 bg-auto" />
      <span className="flex-1 bg-metro" />
      <span className="flex-1 bg-leaf" />
      {["left-[33.3%]", "left-[66.6%]"].map((pos) => (
        <span key={pos} className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink bg-card ${pos}`} />
      ))}
    </div>
  );
}

export function Footer() {
  const { t } = useI18n();
  const f = t.footer;
  const S = t.shell;
  const tools = (["plan", "move", "match"] as const).map((k) => ({ href: `/${k}`, ...S.items[k] }));
  const discover = (["explore", "seasons", "packing", "settings"] as const).map((k) => ({ href: `/${k}`, ...S.items[k] }));
  const column = (title: string, links: { href: string; label: string; hint: string }[]) => (
    <nav aria-label={title}>
      <h2 className="font-display text-sm font-extrabold text-ink">{title}</h2>
      <ul className="mt-3 space-y-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="group inline-flex flex-wrap items-baseline gap-x-2 text-sm font-semibold text-ink hover:text-metro">
              {l.label}
              {l.hint ? <span className="text-xs font-normal text-ink-soft group-hover:text-metro/80">{l.hint}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
  return (
    <footer className="mt-16">
      <RouteEdge />
      <div className="bg-card/60">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="font-display text-lg font-extrabold">SmartJourney AI</p>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-soft">{S.footer.about}</p>
            <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-leaf/25 bg-leaf-soft px-3 py-1 text-xs font-bold text-leaf">
              <span aria-hidden className="h-2 w-2 rounded-full bg-leaf" />
              {S.footer.commission}
            </p>
          </div>
          {column(S.groups.tools, tools)}
          {column(S.groups.discover, discover)}
        </div>
        <div className="border-t border-line">
          <div className="mx-auto max-w-5xl space-y-2 px-4 py-5 text-xs leading-relaxed text-ink-soft">
            <p>
              {f.routing} © <a className="underline hover:text-metro" href="https://www.openstreetmap.org/copyright">{f.contributors}</a> (OSRM) · {f.weather}:{" "}
              <a className="underline hover:text-metro" href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0) · {f.tiles} ©{" "}
              <a className="underline hover:text-metro" href="https://www.openstreetmap.org/copyright">{f.contributors}</a> · {f.fares}
            </p>
            <p>{f.honesty}</p>
            {f.serverEnglish ? <p>{f.serverEnglish}</p> : null}
          </div>
        </div>
      </div>
    </footer>
  );
}
