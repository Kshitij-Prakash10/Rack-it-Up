"use client";

import { useRef, useState } from "react";
import type { AtlasState } from "@/features/explore/atlas";
import { passportBadges } from "@/features/explore/passport";
import { REGION_LABEL, REGIONS } from "@/features/explore/shared";
import { regionColor, regionInk, REGION_EMOJI } from "../explore/regionStyle";
import { isStringArray, useStored } from "../explore/useStored";
import { confetti } from "../motion/confetti";
import { useSession } from "../site/SessionProvider";
import { useI18n } from "@/i18n/client";
import { stateName } from "@/i18n/names";

const EMPTY: string[] = [];

export function Passport({ states }: { states: AtlasState[] }) {
  const [visited, setVisited] = useStored<string[]>("sj_visited", EMPTY, isStringArray);
  const [copied, setCopied] = useState(false);
  const [justStamped, setJustStamped] = useState<string | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const { me } = useSession();
  const { t } = useI18n();
  const P = t.passport;
  const set = new Set(visited);
  const badges = passportBadges(states, visited);
  const earned = badges.filter((b) => b.earned).length;

  function toggle(id: string) {
    const before = passportBadges(states, visited).filter((b) => b.earned).length;
    const next = set.has(id) ? visited.filter((x) => x !== id) : [...visited, id];
    setVisited(next);
    setJustStamped(set.has(id) ? null : id);
    if (passportBadges(states, next).filter((b) => b.earned).length > before) confetti(host.current, 36);
  }

  async function share() {
    const text = P.share(set.size, states.length, earned);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const pct = Math.round((set.size / states.length) * 100);

  return (
    <div ref={host} className="relative space-y-8">
      <header className="grid gap-6 rounded-[32px] bg-night p-6 text-on-night sm:p-9 lg:grid-cols-[1.3fr_1fr] lg:items-center">
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffc861]">{P.kicker}</p>
          <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">
            {P.title} <span className="text-gradient">{P.titleEm}</span>
          </h1>
          <p className="max-w-lg opacity-85">{P.lede}{me?.signedIn ? P.savedAccount : P.savedDevice}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={share} className="press rounded-full bg-auto px-4 py-2 text-sm font-extrabold text-on-auto">{copied ? P.copied : P.copy}</button>
            {set.size ? <button type="button" onClick={() => setVisited([])} className="press rounded-full bg-white/10 px-4 py-2 text-sm font-bold ring-1 ring-white/25">{P.reset}</button> : null}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            { n: set.size, l: P.ofVisited(states.length) },
            { n: `${pct}%`, l: P.ofIndia },
            { n: earned, l: P.ofBadges(badges.length) },
          ].map((x) => (
            <div key={x.l} className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
              <p className="font-display text-3xl font-extrabold">{x.n}</p>
              <p className="text-[11px] font-semibold uppercase tracking-wide opacity-75">{x.l}</p>
            </div>
          ))}
          <div className="col-span-3 h-3 overflow-hidden rounded-full bg-white/15" aria-hidden>
            <div className="h-full rounded-full bg-gradient-to-r from-auto via-[#e0569b] to-[#00b894] transition-[width] duration-700" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </header>

      {REGIONS.map((r) => {
        const list = states.filter((s) => s.region === r);
        const have = list.filter((s) => set.has(s.id)).length;
        return (
          <section key={r} className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
              <span aria-hidden>{REGION_EMOJI[r]}</span> {t.names.regions[r] ?? REGION_LABEL[r]}
              <span className="rounded-full bg-card px-2 py-0.5 text-xs font-bold text-ink-soft ring-1 ring-line">{have}/{list.length}</span>
            </h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {list.map((s) => {
                const on = set.has(s.id);
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(s.id)}
                      className={`press relative flex h-28 w-full flex-col justify-between overflow-hidden rounded-2xl border-2 p-3 text-left transition ${on ? "border-ink shadow-[4px_4px_0_0_var(--color-ink)]" : "border-dashed border-line bg-card hover:border-ink"}`}
                      style={on ? { background: regionColor(s.region), color: regionInk(s.region) } : undefined}
                    >
                      <span className="font-display text-sm font-extrabold leading-tight">{stateName(t, s)}</span>
                      <span className={`text-[11px] font-semibold ${on ? "opacity-85" : "text-ink-soft"}`}>{on ? P.visited : P.tap}</span>
                      {on ? (
                        <span
                          aria-hidden
                          key={justStamped === s.id ? "fresh" : "old"}
                          className={`absolute -right-2 bottom-1 grid h-16 w-16 place-items-center rounded-full border-[3px] border-current font-display text-lg font-extrabold opacity-90 ${justStamped === s.id ? "sj-stamp" : "-rotate-12"}`}
                        >
                          {s.code}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <section className="space-y-3">
        <h2 className="font-display text-2xl font-extrabold">{P.badges}</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {badges.map((b) => (
            <li key={b.id} className={`flex items-center gap-3 rounded-2xl border p-3 transition ${b.earned ? "border-ink bg-card shadow-[3px_3px_0_0_var(--color-auto)]" : "border-line bg-card/60"}`}>
              <span aria-hidden className={`grid h-12 w-12 shrink-0 place-items-center rounded-full text-2xl ${b.earned ? "bg-auto" : "bg-line grayscale"}`}>{b.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{P.badge[b.id]?.title || b.title} {b.earned ? <span className="text-leaf">✓</span> : null}</span>
                <span className="block text-xs text-ink-soft">{P.badge[b.id]?.desc || (b.id.startsWith("region-") ? P.regionDesc(t.names.regions[b.id.slice(7)] ?? b.id.slice(7), b.need) : b.desc)}</span>
                <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-line" aria-label={P.progress(b.have, b.need)}>
                  <span className="block h-full rounded-full bg-metro transition-[width] duration-500" style={{ width: `${(b.have / b.need) * 100}%` }} />
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
