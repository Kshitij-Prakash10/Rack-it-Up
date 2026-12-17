"use client";

import Link from "next/link";
import { useRef, useState, type PointerEvent } from "react";
import type { CityRef } from "@/features/explore/shared";
import { destinationLinks } from "@/features/explore/destinations";
import { regionColor, regionInk } from "./regionStyle";
import { useI18n } from "@/i18n/client";
import { cityLabel } from "@/i18n/atlas/display";

/**
 * Saved cities, reorderable by dragging the ⠿ handle (pointer events, works with touch)
 * or with the ↑ ↓ buttons (keyboard and screen readers).
 */
export function BucketList({ items, onMove, onRemove, onClear, onOpenState }: {
  items: CityRef[];
  onMove: (from: number, to: number) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onOpenState: (stateId: string) => void;
}) {
  const [drag, setDrag] = useState<{ id: string; from: number; dy: number; over: number; h: number } | null>(null);
  const start = useRef(0);
  const list = useRef<HTMLOListElement>(null);
  const { t } = useI18n();
  const B = t.explore.bucket;
  const plans = Object.fromEntries(items.map((city) => [city.id, destinationLinks(city.id, city, t.planQuery).planHref]));

  if (items.length === 0) {
    return (
      <div className="rounded-[24px] border-2 border-dashed border-line p-8 text-center">
        <p className="text-4xl" aria-hidden>🧳</p>
        <p className="mt-2 font-display text-xl font-extrabold">{B.empty}</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">{B.emptyBody}</p>
      </div>
    );
  }

  function onDown(e: PointerEvent<HTMLButtonElement>, id: string, index: number) {
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = e.clientY;
    const first = list.current?.children[0] as HTMLElement | undefined;
    // Row height incl. the 8px gap.
    const h = first ? first.getBoundingClientRect().height + 8 : 64;
    setDrag({ id, from: index, dy: 0, over: index, h });
  }
  function onMoveP(e: PointerEvent<HTMLButtonElement>) {
    if (!drag) return;
    const dy = e.clientY - start.current;
    const over = Math.max(0, Math.min(items.length - 1, drag.from + Math.round(dy / drag.h)));
    setDrag({ ...drag, dy, over });
  }
  function onUp() {
    if (!drag) return;
    if (drag.over !== drag.from) onMove(drag.from, drag.over);
    setDrag(null);
  }

  /** Visual offset for rows the dragged item passes over. */
  function shift(index: number): number {
    if (!drag || index === drag.from) return 0;
    if (drag.from < drag.over && index > drag.from && index <= drag.over) return -drag.h;
    if (drag.from > drag.over && index < drag.from && index >= drag.over) return drag.h;
    return 0;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-ink-soft">
          {B.count(items.length)}
        </p>
        <button type="button" onClick={onClear} className="press rounded-full border border-line px-3 py-1 text-xs font-bold text-ink-soft hover:text-ink">
          {B.clear}
        </button>
      </div>
      <ol ref={list} className="relative space-y-2">
        {items.map((c, index) => {
          const dragging = drag?.id === c.id;
          return (
            <li
              key={c.id}
              className={`flex items-center gap-3 rounded-2xl border bg-card p-2.5 pr-3 ${dragging ? "z-10 border-ink shadow-[0_18px_40px_-16px_rgba(30,21,55,0.55)]" : "border-line transition-transform duration-200"}`}
              style={{ transform: dragging ? `translateY(${drag.dy}px) scale(1.02)` : `translateY(${shift(index)}px)` }}
            >
              <button
                type="button"
                aria-label={B.drag(cityLabel(c))}
                data-no-spark
                onPointerDown={(e) => onDown(e, c.id, index)}
                onPointerMove={onMoveP}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                className="drag-surface grid h-10 w-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-lg text-ink-soft hover:bg-paper active:cursor-grabbing"
              >
                ⠿
              </button>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl font-display text-xs font-extrabold" style={{ background: regionColor(c.region), color: regionInk(c.region) }}>
                {index + 1}
              </span>
              <button type="button" onClick={() => onOpenState(c.stateId)} className="min-w-0 flex-1 text-left">
                <span className="block truncate font-bold">{cityLabel(c)}</span>
                <span className="block truncate text-xs text-ink-soft">{t.names.states[c.stateId] ?? c.stateName}</span>
              </button>
              {plans[c.id] ? (
                <Link href={plans[c.id]!} className="press hidden rounded-full bg-leaf-soft px-3 py-1 text-xs font-bold sm:inline-block">
                  {B.planIt}
                </Link>
              ) : null}
              <span className="flex shrink-0 gap-1">
                <button type="button" aria-label={B.up(cityLabel(c))} disabled={index === 0} onClick={() => onMove(index, index - 1)} className="press h-8 w-8 rounded-full border border-line text-sm disabled:opacity-30">
                  ↑
                </button>
                <button type="button" aria-label={B.down(cityLabel(c))} disabled={index === items.length - 1} onClick={() => onMove(index, index + 1)} className="press h-8 w-8 rounded-full border border-line text-sm disabled:opacity-30">
                  ↓
                </button>
                <button type="button" aria-label={B.remove(cityLabel(c))} onClick={() => onRemove(c.id)} className="press h-8 w-8 rounded-full border border-line text-sm hover:border-signal">
                  ✕
                </button>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
