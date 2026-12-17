"use client";

import { useId, useMemo, useRef, useState } from "react";
import type { AtlasState } from "@/features/explore/atlas";
import { searchAtlas, type SearchHit } from "@/features/explore/search";
import { flattenCities } from "@/features/explore/shared";
import { destinationLabels } from "./destinationLabels";
import { atlasEn, cityLabel } from "@/i18n/atlas/display";
import { regionColor, regionInk } from "./regionStyle";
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
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  // Search the English text (what people type, and what search.ts can normalise); show the UI language.
  const searchable = useMemo(() => states.map((s) => ({ ...s, ...atlasEn(s) })), [states]);
  const byId = useMemo(() => new Map(states.map((s) => [s.id, s])), [states]);
  const labels = useMemo(() => new Map(flattenCities(states).map((c) => [c.id, cityLabel(c)])), [states]);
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
    <div className="relative w-full max-w-xl">
      <div className="flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2.5 shadow-[var(--sj-lift)] focus-within:border-metro/50 focus-within:shadow-[var(--sj-lift-hover)] transition-shadow">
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
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              choose(hits[active]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder={S.placeholder}
          className="min-w-0 flex-1 bg-transparent text-[16px] font-medium text-ink placeholder:text-ink-soft/70 focus:outline-none"
        />
        <VoiceButton
          size="sm"
          lang={speechLang(locale)}
          getText={() => ""}
          setText={(t) => {
            setQ(t);
            setActive(0);
            setOpen(true);
          }}
        />
        {q ? (
          <button type="button" onClick={() => setQ("")} aria-label={S.clear} className="press grid h-6 w-6 place-items-center rounded-full bg-paper text-xs font-bold text-ink-soft hover:text-ink">
            ✕
          </button>
        ) : null}
      </div>

      {open && hits.length > 0 ? (
        <ul id={listId} role="listbox" className="stagger absolute inset-x-0 top-full z-50 mt-2 max-h-80 overflow-auto rounded-2xl border border-line bg-card p-1.5 shadow-[0_24px_60px_-24px_rgba(30,21,55,0.45)]">
          {hits.map((h, i) => (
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
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 ${i === active ? "bg-metro-soft" : ""}`}
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg font-display text-xs font-extrabold" style={{ background: regionColor(h.region), color: regionInk(h.region) }}>
                {h.code}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-ink">
                  {h.kind === "state" ? "🗺️ " : "📍 "}
                  {h.kind === "state" ? (t.names.states[h.id] ?? h.name) : (labels.get(h.id) ?? h.name)}
                </span>
                <span className="block truncate text-xs text-ink-soft">{localSub(h, t, byId.get(h.stateId))}</span>
              </span>
              {h.live ? <span className="shrink-0 rounded-full bg-leaf-soft px-2 py-0.5 text-[10px] font-bold text-leaf">{destinationLabels[locale].transport}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {open && q.trim() && hits.length === 0 ? (
        <p className="absolute inset-x-0 top-full z-50 mt-2 rounded-2xl border border-line bg-card px-4 py-3 text-sm text-ink-soft shadow-lg">
          {S.none(q)}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
        <span className="font-semibold text-ink-soft">{S.try}</span>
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
            className="press rounded-full border border-line bg-card px-2.5 py-1 font-semibold text-ink-soft hover:border-metro hover:text-metro"
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}
