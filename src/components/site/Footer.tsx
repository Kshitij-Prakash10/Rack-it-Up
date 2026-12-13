"use client";

import { useI18n } from "@/i18n/client";

export function Footer() {
  const { t } = useI18n();
  const f = t.footer;
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto max-w-5xl space-y-2 px-4 py-6 text-xs leading-relaxed text-ink-soft">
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
