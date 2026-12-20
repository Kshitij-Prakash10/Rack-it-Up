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
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;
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
        <h1 className="font-display text-3xl font-extrabold leading-tight sm:text-5xl">
          {P.title} <span className="text-gradient">{stateName(t, state)}</span>
        </h1>
        <p className="max-w-2xl text-sm text-ink-soft sm:text-base">{P.lede}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Trip Controls */}
        <aside className="space-y-5 rounded-[20px] border border-line bg-card p-5 lg:sticky lg:top-24 lg:self-start print:hidden">
          <label className="block text-sm font-bold">
            {P.destination}
            <select
              value={config.stateId}
              onChange={(e) => update({ stateId: e.target.value })}
              className="mt-1.5 block w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-metro"
            >
              {states.map((s) => (
                <option key={s.id} value={s.id}>{stateName(t, s)}</option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-bold">
            {P.month}
            <select
              value={config.month}
              onChange={(e) => update({ month: Number(e.target.value) })}
              className="mt-1.5 block w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-metro"
            >
              {MONTH_NAMES.map((m, i) => (
                <option key={m} value={i}>{t.names.months[i] ?? m}</option>
              ))}
            </select>
            <span className={`mt-1.5 block text-xs font-semibold ${inSeason ? "text-leaf" : "text-ink-soft"}`}>
              {inSeason ? P.bestSeason(state.bestTime) : P.bestSeasonIs(state.bestTime)}
            </span>
          </label>

          <label className="block text-sm font-bold">
            <span className="flex items-center justify-between">
              <span>{P.length}</span>
              <span className="tabular-nums text-metro">{P.days(config.days)}</span>
            </span>
            <input
              type="range"
              min={1}
              max={21}
              value={config.days}
              onChange={(e) => update({ days: Number(e.target.value) })}
              className="mt-2 w-full accent-[var(--color-metro)]"
            />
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
                    className={`press rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      on ? "border-metro bg-metro text-white" : "border-line bg-paper text-ink hover:border-metro"
                    }`}
                  >
                    {P.activities[a]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {state.tip ? (
            <p className="rounded-xl border border-auto-deep/30 bg-auto/15 p-3 text-xs leading-relaxed text-ink">
              <strong className="font-bold">{P.headsUp}</strong> {state.tip}
            </p>
          ) : null}
        </aside>

        {/* Checklist */}
        <section className="space-y-4">
          {/* Visible completion progress bar */}
          <div className="flex flex-wrap items-center gap-4 rounded-[20px] border border-line bg-card p-4 sm:p-5">
            <div className="min-w-[180px] flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-extrabold tabular-nums text-ink">
                  {P.packed(done, items.length)} {done === items.length && items.length ? "🎉" : ""}
                </p>
                <span className="font-display text-sm font-extrabold tabular-nums text-leaf">{pct}%</span>
              </div>
              <div
                className="mt-2 h-3 overflow-hidden rounded-full bg-line"
                role="progressbar"
                aria-valuenow={done}
                aria-valuemin={0}
                aria-valuemax={items.length}
                aria-label={P.packed(done, items.length)}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-leaf to-[#00b894] transition-[width] duration-500 motion-reduce:transition-none"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
            <div className="flex gap-2 print:hidden">
              <button
                type="button"
                onClick={() => update({}, [])}
                className="press rounded-xl border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink hover:border-ink"
              >
                {P.untick}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="press rounded-xl bg-ink px-3.5 py-2 text-xs font-bold text-paper"
              >
                {P.print}
              </button>
            </div>
          </div>

          {/* Grouped categories */}
          <div className="grid gap-4 md:grid-cols-2">
            {GROUPS.map((g) => {
              const list = items.filter((i) => i.group === g);
              if (!list.length) return null;
              const groupDone = list.filter((i) => checked.has(i.id)).length;
              return (
                <div key={g} className="rounded-[20px] border border-line bg-card p-4">
                  <div className="mb-3 flex items-center justify-between gap-2 border-b border-line pb-2.5">
                    <h2 className="font-display text-base font-extrabold text-ink">
                      <span aria-hidden className="mr-1.5">{GROUP_EMOJI[g]}</span>
                      {P.groups[g] ?? g}
                    </h2>
                    <span className={`rounded-lg px-2 py-0.5 text-xs font-bold tabular-nums ${groupDone === list.length ? "bg-leaf-soft text-leaf" : "bg-paper text-ink-soft"}`}>
                      {groupDone}/{list.length}
                    </span>
                  </div>
                  <ul className="space-y-1">
                    {list.map((i) => {
                      const on = checked.has(i.id);
                      return (
                        <li key={i.id}>
                          <label className={`flex cursor-pointer items-start gap-3 rounded-xl px-2.5 py-2 transition hover:bg-paper ${on ? "opacity-65" : ""}`}>
                            <input
                              type="checkbox"
                              checked={on}
                              onChange={() => tick(i.id)}
                              className="peer sr-only"
                            />
                            <span
                              aria-hidden
                              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 text-[11px] font-black transition motion-reduce:transition-none peer-focus-visible:outline-2 peer-focus-visible:outline-metro ${
                                on ? "border-leaf bg-leaf text-white" : "border-line bg-paper"
                              }`}
                            >
                              {on ? "✓" : ""}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className={`block text-sm font-semibold leading-snug ${on ? "line-through text-ink-soft" : "text-ink"}`}>
                                {itemLabel(i)}
                              </span>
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

          {/* Add custom item */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addCustom();
            }}
            className="flex items-center gap-2 print:hidden"
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={40}
              placeholder={config.custom.length >= 12 ? P.max : P.add}
              disabled={config.custom.length >= 12}
              className="min-w-0 flex-1 rounded-xl border border-line bg-card px-4 py-2.5 text-sm text-ink placeholder:text-ink-soft/75 focus-visible:outline-2 focus-visible:outline-metro"
              aria-label={P.addLabel}
            />
            <VoiceButton lang={speechLang(locale)} getText={() => ""} setText={(spoken) => setDraft(spoken.slice(0, 40))} />
            <button
              type="submit"
              className="press shrink-0 rounded-xl bg-auto px-4 py-2.5 text-sm font-extrabold text-on-auto disabled:opacity-50"
              disabled={!draft.trim()}
            >
              {P.addButton}
            </button>
          </form>

          {config.custom.length ? (
            <div className="flex flex-wrap gap-1.5 print:hidden">
              {config.custom.map((x, i) => (
                <button
                  key={`${x}-${i}`}
                  type="button"
                  onClick={() => update({ custom: config.custom.filter((_, j) => j !== i) })}
                  className="press rounded-xl border border-line bg-card px-3 py-1 text-xs font-semibold text-ink hover:border-signal hover:text-signal"
                  aria-label={P.remove(x)}
                >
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
