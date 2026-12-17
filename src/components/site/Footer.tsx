"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/client";

export function Footer() {
  const { t } = useI18n();
  const f = t.footer;
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto max-w-5xl space-y-2 px-4 py-6 text-xs leading-relaxed text-ink-soft">
        <nav aria-label={t.titles.explore} className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
          {(["explore", "seasons", "packing", "settings"] as const).map((k) => (
            <Link key={k} href={`/${k}`} className="text-ink-soft underline-offset-4 hover:text-metro hover:underline">{t.titles[k]}</Link>
          ))}
        </nav>
        <p>
          {f.routing} © <a className="underline hover:text-metro" href="https://www.openstreetmap.org/copyright">{f.contributors}</a> (OSRM) · {f.weather}:{" "}
          <a className="underline hover:text-metro" href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0) · {f.tiles} ©{" "}
          <a className="underline hover:text-metro" href="https://www.openstreetmap.org/copyright">{f.contributors}</a> · {f.fares}
        </p>
        <p>{f.honesty}</p>
        {f.serverEnglish ? <p>{f.serverEnglish}</p> : null}
      </div>
    </footer>
  );
}
