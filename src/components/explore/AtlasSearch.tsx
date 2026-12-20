"use client";

import { useId, useMemo, useRef, useState } from "react";
import type { AtlasState } from "@/features/explore/atlas";
import { destinationLinks, destinationRoutes } from "@/features/explore/destinations";
import { searchAtlas, type SearchHit } from "@/features/explore/search";
import { flattenCities, REGION_LABEL } from "@/features/explore/shared";
import { categoryLabel, destinationLabels } from "./destinationLabels";
import { atlasEn, cityLabel } from "@/i18n/atlas/display";
import { REGION_EMOJI, regionColor, regionInk } from "./regionStyle";
import { useI18n } from "@/i18n/client";
import type { Messages } from "@/i18n/messages";
import { speechLang } from "../voice/speech";
import { VoiceButton } from "../voice/VoiceButton";

const EXAMPLES = ["Manali", "biryani", "Hornbill", "backwaters", "Ladakh", "Taj Mahal"];

/** An English atlas phrase (capital, dish, festival, sight) of this state in the UI language. */
function localText(s: AtlasState | undefined, x: string): string {
  if (!s) return x;
  const en = atlasEn(s);
  if (x === en.capital) return s.capital;
  for (const k of ["famousFor", "foods", "festivals"] as const) {
    const i = en[k].indexOf(x);
    if (i >= 0) return s[k][i] ?? x;
  }
  return x;
}

/** The hit's second line in the UI language (search.ts builds it in English). */
function localSub(h: SearchHit, t: Messages, s: AtlasState | undefined): string {
  const S = t.explore.search;
  if (h.kind === "city") return t.names.states[h.stateId] ?? h.sub;
  const typed = /^(State|Union territory) · capital (.+)$/.exec(h.sub);
  if (typed) return S.stateSub(typed[1] === "State" ? t.names.state : t.names.ut, localText(s, typed[2]));
  const known = /^Known for (.+)$/.exec(h.sub);
  if (known) return S.knownFor(localText(s, known[1]));
  const cap = /^Capital (.+)$/.exec(h.sub);
  return cap ? S.capital(localText(s, cap[1])) : h.sub;
}

/** Accessible combobox over the atlas (instant, in the browser; same ranking as GET /api/explore?q=). */
export function AtlasSearch({ states, onSelect }: { states: AtlasState[]; onSelect: (hit: SearchHit) => void }) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const { locale, t } = useI18n();
  const S = t.explore.search;
  const L = destinationLabels[locale];
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  // Search the English text (what people type, and what search.ts can normalise); show the UI language.
  const searchable = useMemo(() => states.map((s) => ({ ...s, ...atlasEn(s) })), [states]);
  const byId = useMemo(() => new Map(states.map((s) => [s.id, s])), [states]);
  const allCities = useMemo(() => flattenCities(states), [states]);
  const cityById = useMemo(() => new Map(allCities.map((c) => [c.id, c])), [allCities]);
  const labels = useMemo(() => new Map(allCities.map((c) => [c.id, cityLabel(c)])), [allCities]);
  const hits = useMemo(() => {
    const found = searchAtlas(searchable, q, { limit: 8 });
    // Also match state names typed in the UI language (e.g. "गोवा").
    const needle = q.trim().toLowerCase();
    if (!needle || locale === "en") return found;
    const extra = states
      .filter((s) => (t.names.states[s.id] ?? "").toLowerCase().includes(needle) && !found.some((h) => h.kind === "state" && h.id === s.id))
      .map((s): SearchHit => ({ kind: "state", id: s.id, stateId: s.id, name: s.name, sub: `${s.type === "ut" ? "Union territory" : "State"} · capital ${atlasEn(s).capital}`, code: s.code, region: s.region, live: s.cities.find((c) => c.live)?.live ?? null, score: 100 }));
    return [...extra, ...found].slice(0, 8);
  }, [states, searchable, q, locale, t]);
  const listId = `${id}-list`;

  function choose(hit: SearchHit | undefined) {
    if (!hit) return;
    onSelect(hit);
    setQ("");
    setOpen(false);
  }

  return (
    <div className="relative z-40 w-full max-w-2xl">
      <div className="flex items-center gap-2 rounded-xl border border-white/25 bg-card px-4 py-2.5 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.65)] ring-1 ring-black/10 transition-shadow focus-within:border-auto focus-within:ring-2 focus-within:ring-auto/40">
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-metro" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded={open && hits.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && hits[active] ? `${id}-opt-${active}` : undefined}
          aria-label={S.label}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.max(0, Math.min(a + 1, hits.length - 1)));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(0, a - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              choose(hits[active]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder={S.placeholder}
          className="min-w-0 flex-1 bg-transparent text-[16px] font-medium text-ink placeholder:text-ink-soft/75 focus:outline-none"
        />
        <VoiceButton
          size="sm"
          lang={speechLang(locale)}
          getText={() => ""}
          setText={(spoken) => {
            setQ(spoken);
            setActive(0);
            setOpen(true);
          }}
        />
        {q ? (
          <button
            type="button"
            onClick={() => setQ("")}
            aria-label={S.clear}
            className="press grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-paper text-xs font-bold text-ink-soft hover:text-ink"
          >
            ✕
          </button>
        ) : null}
      </div>

      {open && hits.length > 0 ? (
        <ul
          id={listId}
          role="listbox"
          className="stagger absolute inset-x-0 top-full z-50 mt-2 max-h-88 overflow-y-auto rounded-[20px] border border-line bg-card p-2 text-ink shadow-[0_28px_64px_-20px_rgba(10,8,21,0.55)]"
        >
          {hits.map((h, i) => {
            const stateObj = byId.get(h.stateId);
            const cityObj = h.kind === "city" ? cityById.get(h.id) : undefined;
            const route = h.kind === "city" ? destinationRoutes[h.id] : undefined;
            const links = cityObj ? destinationLinks(h.id, cityObj, t.planQuery) : null;
            const hasPlan = h.kind === "city" ? Boolean(links?.planHref) : Boolean(h.live);
            const hasTransport = h.kind === "city" ? Boolean(links?.moveHref) : Boolean(h.live);
            const cat = h.kind === "city"
              ? categoryLabel(L, route?.category)
              : stateObj?.type === "ut"
                ? t.names.ut
                : t.names.state;
            const regionText = t.names.regions[h.region] ?? REGION_LABEL[h.region];

            return (
              <li
                key={`${h.kind}:${h.id}`}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={i === active}
                onPointerDown={(e) => {
                  e.preventDefault();
                  choose(h);
                }}
                onPointerEnter={() => setActive(i)}
                className={`flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 transition-colors ${i === active ? "bg-metro-soft" : "hover:bg-paper"}`}
              >
                <span
                  className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl font-display text-xs font-extrabold"
                  style={{ background: regionColor(h.region), color: regionInk(h.region) }}
                >
                  {h.code}
                </span>
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-display text-sm font-extrabold text-ink">
                      {h.kind === "state" ? (t.names.states[h.id] ?? h.name) : (labels.get(h.id) ?? h.name)}
                    </span>
                    {cat ? (
                      <span className="rounded-md bg-paper px-1.5 py-0.5 text-[10px] font-bold text-ink-soft ring-1 ring-line">
                        {cat}
                      </span>
                    ) : null}
                  </span>
                  <span className="block truncate text-xs text-ink-soft">
                    {localSub(h, t, stateObj)} · {REGION_EMOJI[h.region]} {regionText}
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {hasPlan ? (
                      <span className="rounded-full bg-metro-soft px-2 py-0.5 text-[10px] font-bold text-metro">
                        {L.plan}
                      </span>
                    ) : null}
                    {hasTransport ? (
                      <span className="rounded-full bg-leaf-soft px-2 py-0.5 text-[10px] font-bold text-leaf">
                        {L.transport}
                      </span>
                    ) : null}
                    {!hasPlan && !hasTransport ? (
                      <span className="rounded-full bg-paper px-2 py-0.5 text-[10px] font-semibold text-ink-soft ring-1 ring-line">
                        {L.discovery}
                      </span>
                    ) : null}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      ) : null}
      {open && q.trim() && hits.length === 0 ? (
        <p className="absolute inset-x-0 top-full z-50 mt-2 rounded-[20px] border border-line bg-card px-4 py-3 text-sm text-ink-soft shadow-xl">
          {S.none(q)}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold text-white/75">{S.try}</span>
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => {
              setQ(ex);
              setActive(0);
              setOpen(true);
              inputRef.current?.focus();
            }}
            className="press rounded-xl border border-white/20 bg-white/10 px-2.5 py-1 font-semibold text-white/90 transition hover:border-auto hover:bg-white/20"
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}
