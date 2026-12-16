"use client";

import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { AtlasState } from "@/features/explore/atlas";
import type { Region } from "@/features/explore/shared";
import { regionColor, regionInk } from "./regionStyle";

const COLS = 9;
const ROWS = 7;

/**
 * A tile-grid cartogram: one equal tile per state/UT, placed roughly where it sits.
 * Deliberately not a boundary map — it shows every state equally and draws no borders.
 * Arrow keys move between tiles (roving tabindex); Enter/Space selects.
 */
export function TileMap({ states, selectedId, region, onSelect }: {
  states: AtlasState[];
  selectedId: string | null;
  region: Region | null;
  onSelect: (id: string) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string>(selectedId ?? states[0]?.id ?? "");
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const byCell = useMemo(() => new Map(states.map((s) => [`${s.grid.row}:${s.grid.col}`, s])), [states]);
  const shown = states.find((s) => s.id === (hover ?? selectedId));

  function moveFocus(from: AtlasState, dr: number, dc: number) {
    // Walk in the direction; if the next cell is empty, look one row/col either side.
    for (let step = 1; step < Math.max(COLS, ROWS); step++) {
      const r = from.grid.row + dr * step;
      const c = from.grid.col + dc * step;
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) break;
      const candidates = [byCell.get(`${r}:${c}`), ...(dr ? [byCell.get(`${r}:${c - 1}`), byCell.get(`${r}:${c + 1}`)] : [byCell.get(`${r - 1}:${c}`), byCell.get(`${r + 1}:${c}`)])];
      const next = candidates.find(Boolean);
      if (next) {
        setFocusId(next.id);
        refs.current.get(next.id)?.focus();
        return;
      }
    }
  }

  function onKey(e: KeyboardEvent<HTMLButtonElement>, s: AtlasState) {
    const dir: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const d = dir[e.key];
    if (!d) return;
    e.preventDefault();
    moveFocus(s, d[0], d[1]);
  }

  const center = { r: 3, c: 4 };
  return (
    <div className="relative">
      <div
        role="group"
        aria-label="Map of India's states and union territories as tiles. Use arrow keys to move."
        className="grid gap-1 sm:gap-1.5"
        style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${ROWS}, minmax(0, 1fr))` }}
      >
        {states.map((s) => {
          const dim = region !== null && s.region !== region;
          const selected = s.id === selectedId;
          const live = s.cities.some((c) => c.live);
          const dist = Math.abs(s.grid.row - center.r) + Math.abs(s.grid.col - center.c);
          return (
            <button
              key={s.id}
              ref={(el) => {
                if (el) refs.current.set(s.id, el);
                else refs.current.delete(s.id);
              }}
              type="button"
              tabIndex={s.id === focusId ? 0 : -1}
              aria-pressed={selected}
              aria-label={`${s.name}${s.type === "ut" ? ", union territory" : ""}${live ? ", rides priced in SmartJourney" : ""}`}
              onClick={() => {
                setFocusId(s.id);
                onSelect(s.id);
              }}
              onKeyDown={(e) => onKey(e, s)}
              onFocus={() => setFocusId(s.id)}
              onPointerEnter={() => setHover(s.id)}
              onPointerLeave={() => setHover((h) => (h === s.id ? null : h))}
              className={`sj-pop group relative aspect-square rounded-[10px] font-display text-[11px] font-extrabold transition-all duration-200 sm:rounded-[14px] sm:text-sm ${
                selected ? "z-10 scale-110 ring-[3px] ring-ink ring-offset-2 ring-offset-paper" : "hover:z-10 hover:-translate-y-0.5 hover:scale-110 hover:shadow-lg"
              } ${dim ? "opacity-20 saturate-50" : ""} ${s.type === "ut" ? "border-2 border-dashed border-white/70" : ""}`}
              style={{
                gridRow: s.grid.row + 1,
                gridColumn: s.grid.col + 1,
                background: regionColor(s.region),
                color: regionInk(s.region),
                "--i": dist,
              } as React.CSSProperties}
            >
              <span className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)]">{s.code}</span>
              {live ? (
                <span aria-hidden className="sj-live-dot absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-white ring-1 ring-ink/40 sm:h-2 sm:w-2" />
              ) : null}
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className="mt-3 min-h-6 text-center text-sm font-semibold text-ink-soft">
        {shown ? (
          <>
            <span className="text-ink">{shown.name}</span> · {shown.type === "ut" ? "Union territory" : "State"} · capital {shown.capital}
          </>
        ) : (
          "Hover or tap a tile · dashed = union territory · dot = rides priced"
        )}
      </p>
    </div>
  );
}
