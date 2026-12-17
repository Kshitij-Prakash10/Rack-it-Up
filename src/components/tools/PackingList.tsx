"use client";

import { useRef, useState } from "react";
import type { AtlasState } from "@/features/explore/atlas";
import { ACTIVITIES, GROUPS, packingList, type Activity } from "@/features/explore/packing";
import { MONTH_NAMES, monthsFromBestTime } from "@/features/explore/seasons";
import { useStored } from "../explore/useStored";
import { confetti } from "../motion/confetti";
import { useI18n } from "@/i18n/client";
import { atlasEn } from "@/i18n/atlas/display";
import { fill, stateName } from "@/i18n/names";
import { speechLang } from "../voice/speech";
import { VoiceButton } from "../voice/VoiceButton";

interface Config {
  stateId: string;
  month: number;
  days: number;
  activities: string[];
  custom: string[];
}
interface Saved {
  checked: string[];
  config: Partial<Config>;
}

const GROUP_EMOJI: Record<(typeof GROUPS)[number], string> = { Documents: "🪪", Clothing: "👕", Health: "💊", Gadgets: "🔌", Extras: "✨" };
const isSaved = (v: unknown): v is Saved => typeof v === "object" && v !== null && Array.isArray((v as Saved).checked) && typeof (v as Saved).config === "object";
const NONE: Saved | null = null;
const isSavedOrNull = (v: unknown): v is Saved | null => v === null || isSaved(v);

export function PackingList({ states, defaultMonth }: { states: AtlasState[]; defaultMonth: number }) {
  const [saved, setSaved] = useStored<Saved | null>("sj_packing", NONE, isSavedOrNull);
  const [draft, setDraft] = useState("");
  const { locale, t } = useI18n();
  const P = t.packing;
  const host = useRef<HTMLDivElement>(null);

  const c = saved?.config ?? {};
  const config: Config = {
    stateId: states.some((s) => s.id === c.stateId) ? c.stateId! : "goa",
    month: typeof c.month === "number" && c.month >= 0 && c.month < 12 ? c.month : defaultMonth,
    days: typeof c.days === "number" ? Math.max(1, Math.min(30, c.days)) : 4,
    activities: Array.isArray(c.activities) ? c.activities.filter((a): a is Activity => (ACTIVITIES as readonly string[]).includes(a)) : ["city"],
    custom: Array.isArray(c.custom) ? c.custom.filter((x) => typeof x === "string").slice(0, 12) : [],
  };
  const checked = new Set(saved?.checked ?? []);
  const state = states.find((s) => s.id === config.stateId)!;
  const items = [
    ...packingList({ stateId: state.id, region: state.region, month: config.month, days: config.days, tip: atlasEn(state).tip, activities: config.activities as Activity[] }),
    ...config.custom.map((label, i) => ({ id: `custom-${i}-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30)}`, label, group: "Extras" as const, why: P.byYou, custom: true })),
  ];
  // Generated items are translated by id; the count after "×" is taken from the English label.
  const itemLabel = (i: { id: string; label: string; custom?: boolean }) => {
    if (i.custom) return i.label;
    const tpl = P.items[i.id];
    return tpl ? fill(tpl, { count: /× (\d+)/.exec(i.label)?.[1] ?? "" }) : i.label;
  };
  const itemWhy = (i: { id: string; why?: string; custom?: boolean }) => {
    if (i.custom || !i.why) return i.why;
    if (i.id === "permit") return state.tip ?? i.why; // the state's own travel tip, in the UI language
    const key = i.id === "thermals" && /altitude/i.test(i.why) ? "thermalsHigh" : i.id;
    const tpl = P.why[key];
    return tpl ? fill(tpl, { count: /^(\d+)/.exec(i.why)?.[1] ?? "" }) : i.why;
  };
  const done = items.filter((i) => checked.has(i.id)).length;
  const inSeason = monthsFromBestTime(atlasEn(state).bestTime).includes(config.month);

  const update = (patch: Partial<Config>, nextChecked = [...checked]) =>
    setSaved({ checked: nextChecked.slice(0, 200), config: { ...config, ...patch } });

  function tick(id: string) {
    const next = new Set(checked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    update({}, [...next]);
    const ids = new Set(items.map((i) => i.id));
    if (!checked.has(id) && [...next].filter((x) => ids.has(x)).length === items.length) confetti(host.current, 40);
  }

  function addCustom() {
    const label = draft.trim().slice(0, 40);
    if (!label || config.custom.length >= 12) return;
    update({ custom: [...config.custom, label] });
    setDraft("");
  }

  return (
    <div ref={host} className="relative space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">{P.kicker}</p>
        <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">
          {P.title} <span className="text-gradient">{stateName(t, state)}</span> 🎒
        </h1>
        <p className="max-w-2xl text-ink-soft">{P.lede}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* Controls */}
        <aside className="space-y-5 rounded-[24px] border border-line bg-card p-5 lg:sticky lg:top-24 lg:self-start print:hidden">
          <label className="block text-sm font-bold">
            {P.destination}
            <select value={config.stateId} onChange={(e) => update({ stateId: e.target.value })} className="mt-1 block w-full rounded-xl border border-line bg-paper px-3 py-2.5 font-semibold">
              {states.map((s) => (
                <option key={s.id} value={s.id}>{stateName(t, s)}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-bold">
            {P.month}
            <select value={config.month} onChange={(e) => update({ month: Number(e.target.value) })} className="mt-1 block w-full rounded-xl border border-line bg-paper px-3 py-2.5 font-semibold">
              {MONTH_NAMES.map((m, i) => (
                <option key={m} value={i}>{t.names.months[i] ?? m}</option>
              ))}
            </select>
            <span className={`mt-1 block text-xs font-semibold ${inSeason ? "text-leaf" : "text-ink-soft"}`}>{inSeason ? P.bestSeason(state.bestTime) : P.bestSeasonIs(state.bestTime)}</span>
          </label>
          <label className="block text-sm font-bold">
            {P.length} <span className="text-metro">{P.days(config.days)}</span>
            <input type="range" min={1} max={21} value={config.days} onChange={(e) => update({ days: Number(e.target.value) })} className="mt-2 w-full accent-[var(--color-metro)]" />
          </label>
          <fieldset>
            <legend className="text-sm font-bold">{P.what}</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ACTIVITIES.map((a) => {
                const on = config.activities.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={on}
                    onClick={() => update({ activities: on ? config.activities.filter((x) => x !== a) : [...config.activities, a] })}
                    className={`press rounded-full border-2 px-3 py-1.5 text-xs font-bold transition ${on ? "border-ink bg-ink text-paper" : "border-line bg-paper hover:border-ink"}`}
                  >
                    {P.activities[a]}
                  </button>
                );
              })}
            </div>
          </fieldset>
          {state.tip ? <p className="rounded-xl bg-signal-soft p-3 text-xs"><strong>{P.headsUp}</strong> {state.tip}</p> : null}
        </aside>

        {/* Checklist */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-card p-4">
            <div className="min-w-[160px] flex-1">
              <p className="text-sm font-bold">{P.packed(done, items.length)} {done === items.length && items.length ? "🎉" : ""}</p>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full bg-gradient-to-r from-leaf to-[#a77de0] transition-[width] duration-500" style={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }} />
              </div>
            </div>
            <div className="flex gap-2 print:hidden">
              <button type="button" onClick={() => update({}, [])} className="press rounded-full border border-line px-3 py-1.5 text-xs font-bold hover:border-ink">{P.untick}</button>
              <button type="button" onClick={() => window.print()} className="press rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-paper">{P.print}</button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {GROUPS.map((g) => {
              const list = items.filter((i) => i.group === g);
              if (!list.length) return null;
              return (
                <div key={g} className="rounded-2xl border border-line bg-card p-4">
                  <h2 className="mb-2 font-display text-lg font-extrabold"><span aria-hidden>{GROUP_EMOJI[g]}</span> {P.groups[g] ?? g}</h2>
                  <ul className="space-y-1">
                    {list.map((i) => {
                      const on = checked.has(i.id);
                      return (
                        <li key={i.id}>
                          <label className={`flex cursor-pointer items-start gap-3 rounded-xl px-2 py-1.5 transition hover:bg-paper ${on ? "opacity-60" : ""}`}>
                            <input type="checkbox" checked={on} onChange={() => tick(i.id)} className="peer sr-only" />
                            <span aria-hidden className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 text-[11px] font-black transition peer-focus-visible:outline-2 peer-focus-visible:outline-metro ${on ? "scale-110 border-leaf bg-leaf text-white" : "border-line"}`}>
                              {on ? "✓" : ""}
                            </span>
                            <span className="min-w-0">
                              <span className={`block text-sm font-semibold ${on ? "line-through" : ""}`}>{itemLabel(i)}</span>
                              {i.why ? <span className="block text-xs text-ink-soft">{itemWhy(i)}</span> : null}
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              addCustom();
            }}
            className="flex gap-2 print:hidden"
          >
            <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={40} placeholder={config.custom.length >= 12 ? P.max : P.add} disabled={config.custom.length >= 12} className="min-w-0 flex-1 rounded-full border border-line bg-card px-4 py-2.5 text-sm" aria-label={P.addLabel} />
            <VoiceButton lang={speechLang(locale)} getText={() => ""} setText={(t) => setDraft(t.slice(0, 40))} />
            <button type="submit" className="press rounded-full bg-auto px-4 py-2 text-sm font-extrabold text-on-auto" disabled={!draft.trim()}>{P.addButton}</button>
          </form>
          {config.custom.length ? (
            <div className="flex flex-wrap gap-1.5 print:hidden">
              {config.custom.map((x, i) => (
                <button key={`${x}-${i}`} type="button" onClick={() => update({ custom: config.custom.filter((_, j) => j !== i) })} className="press rounded-full border border-line px-2.5 py-1 text-xs font-semibold hover:border-signal" aria-label={P.remove(x)}>
                  {x} ✕
                </button>
              ))}
            </div>
          ) : null}
          <p className="text-xs text-ink-soft">{P.note} {saved ? P.autosaved : ""}</p>
        </section>
      </div>
    </div>
  );
}
