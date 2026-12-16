"use client";

import { useId, useMemo, useRef, useState } from "react";
import type { AtlasState } from "@/features/explore/atlas";
import { searchAtlas, type SearchHit } from "@/features/explore/search";
import { regionColor, regionInk } from "./regionStyle";
import { useI18n } from "@/i18n/client";
import { speechLang } from "../voice/speech";
import { VoiceButton } from "../voice/VoiceButton";

const EXAMPLES = ["Manali", "biryani", "Hornbill", "backwaters", "Ladakh", "Taj Mahal"];

/** Accessible combobox over the atlas (instant, in the browser; same ranking as GET /api/explore?q=). */
export function AtlasSearch({ states, onSelect }: { states: AtlasState[]; onSelect: (hit: SearchHit) => void }) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const { locale } = useI18n();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const hits = useMemo(() => searchAtlas(states, q, { limit: 8 }), [states, q]);
  const listId = `${id}-list`;

  function choose(hit: SearchHit | undefined) {
    if (!hit) return;
    onSelect(hit);
    setQ("");
    setOpen(false);
  }

  return (
    <div className="relative w-full max-w-xl">
      <div className="flex items-center gap-2 rounded-full border-2 border-ink bg-card px-4 py-2.5 shadow-[4px_4px_0_0_var(--color-metro)] focus-within:shadow-[2px_2px_0_0_var(--color-metro)] transition-shadow">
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
          aria-label="Search states, cities, food or festivals"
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
              setActive((a) => Math.min(a + 1, hits.length - 1));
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
          placeholder="Search a state, city, dish or festival…"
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
          <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="press grid h-6 w-6 place-items-center rounded-full bg-paper text-xs font-bold text-ink-soft hover:text-ink">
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
                  {h.name}
                </span>
                <span className="block truncate text-xs text-ink-soft">{h.sub}</span>
              </span>
              {h.live ? <span className="shrink-0 rounded-full bg-leaf-soft px-2 py-0.5 text-[10px] font-bold text-leaf">Rides priced</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {open && q.trim() && hits.length === 0 ? (
        <p className="absolute inset-x-0 top-full z-50 mt-2 rounded-2xl border border-line bg-card px-4 py-3 text-sm text-ink-soft shadow-lg">
          Nothing matches “{q}”. Try a city, a dish or a festival.
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
        <span className="font-semibold text-ink-soft">Try:</span>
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
