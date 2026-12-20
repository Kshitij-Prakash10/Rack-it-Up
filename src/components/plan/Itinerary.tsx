"use client";

import Link from "next/link";
import type { Constraints, Itinerary, ItineraryItem, Leg } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { stopOrder } from "../map/tripStops";
import { EstBadge, Spinner } from "../ui";
import { EDIT_COPY } from "./editCopy";
import { formatCo2, formatInr, formatMinutes, MODE_META } from "../format";

const KIND_ICON: Record<ItineraryItem["kind"], string> = { visit: "🏛️", food: "🍛", stay: "🛏️", transit: "🚉" };

type Row = { type: "item"; item: ItineraryItem } | { type: "leg"; leg: Leg };
type CompareConstraints = Pick<Constraints, "partySize" | "preference" | "safety">;
type LegConstraints = CompareConstraints & Pick<Constraints, "city">;

/**
 * Put each leg between the items it connects. Legs arrive in travel order, so
 * walk items in order and attach the next pending leg when it ends at this item
 * and starts where we last were. Unmatched legs go at the end.
 */
function rowsForDay(items: ItineraryItem[], legs: Leg[]): Row[] {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  const pending = [...legs];
  const rows: Row[] = [];
  let here: string | null = null;
  for (const item of sorted) {
    const next = pending[0];
    if (
      next &&
      item.placeLandmarkId &&
      next.toLandmarkId === item.placeLandmarkId &&
      (here === null || next.fromLandmarkId === here)
    ) {
      rows.push({ type: "leg", leg: next });
      pending.shift();
    }
    rows.push({ type: "item", item });
    if (item.placeLandmarkId) here = item.placeLandmarkId;
  }
  for (const leg of pending) rows.push({ type: "leg", leg });
  return rows;
}

function LegRow({ leg, constraints, nameOf, highlighted }: {
  leg: Leg;
  constraints: LegConstraints;
  nameOf: (id: string) => string;
  highlighted: boolean;
}) {
  const { t } = useI18n();
  const meta = MODE_META[leg.chosenMode];
  return (
    <li className="relative pl-11">
      <span aria-hidden className="absolute bottom-0 left-[17px] top-0 w-[5px] rounded" style={{ background: meta.color }} />
      <div
        className={`my-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-3 py-2 text-sm ${
          highlighted ? "diff-in border-leaf/45 bg-leaf-soft ring-1 ring-leaf/35" : "border-line/70 bg-paper"
        }`}
      >
        <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ background: meta.color, color: meta.text }}>
          <span aria-hidden>{meta.emoji}</span>
          {leg.chosenLabel}
        </span>
        <span className="font-bold tabular-nums text-ink">{formatInr(leg.costInr)}</span>
        {leg.chosenMode !== "walk" ? <EstBadge /> : null}
        <span className="tabular-nums text-ink-soft">{formatMinutes(leg.minutes)}</span>
        <span className="tabular-nums text-ink-soft">{formatCo2(leg.co2g)} CO₂</span>
        <span className="tabular-nums text-ink-soft">{leg.departAt}</span>
        <Link
          href={{
            pathname: "/move",
            query: {
              city: constraints.city,
              from: leg.fromLandmarkId,
              to: leg.toLandmarkId,
              at: leg.departAt,
              party: constraints.partySize,
              pref: constraints.preference,
              safety: constraints.safety,
            },
          }}
          className="ml-auto text-sm font-semibold text-metro underline-offset-4 hover:underline"
          aria-label={t.plan.compareAria(nameOf(leg.fromLandmarkId), nameOf(leg.toLandmarkId))}
        >
          {t.plan.compare}
        </Link>
      </div>
    </li>
  );
}

/** `stop` is the place's number on the trip map. */
function ItemRow({ item, stop, onRemove, removing, busy, rescued }: { item: ItineraryItem; stop: number | null; rescued: boolean; onRemove?: (item: ItineraryItem) => void; removing?: boolean; busy?: boolean }) {
  const { t, locale } = useI18n();
  const canRemove = onRemove && (item.kind === "visit" || item.kind === "food");
  return (
    <li className="relative pl-11">
      <span aria-hidden className="absolute bottom-0 left-[18px] top-0 w-[3px] bg-metro/20" />
      <span
        aria-hidden
        className={`absolute left-[7px] top-4 z-10 grid h-[25px] w-[25px] place-items-center rounded-full border-[3px] text-[11px] font-extrabold leading-none tabular-nums ${
          rescued ? "border-metro bg-metro-soft text-metro" : "border-ink bg-card text-ink"
        }`}
      >
        {stop}
      </span>
      <div className={`my-0.5 rounded-xl px-2 py-2.5 transition-colors ${rescued ? "bg-metro-soft/55 ring-1 ring-metro/30" : ""}`}>
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-soft">{t.slots[item.timeSlot] ?? item.timeSlot}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <h4 className="text-[16px] font-bold leading-snug text-ink">
            <span aria-hidden className="mr-1.5">{KIND_ICON[item.kind]}</span>
            {item.title}
          </h4>
          {item.estCostInr !== null ? (
            <span className="ml-auto inline-flex items-center gap-1.5 text-sm tabular-nums">
              <span className="font-bold text-ink">{item.estCostInr === 0 ? t.plan.free : formatInr(item.estCostInr)}</span>
              {item.costEstimated && item.estCostInr !== 0 ? <EstBadge /> : null}
            </span>
          ) : null}
          {canRemove ? (
            <button
              type="button"
              onClick={() => onRemove(item)}
              disabled={busy}
              aria-label={EDIT_COPY[locale].remove(item.title)}
              title={EDIT_COPY[locale].remove(item.title)}
              className="press ml-auto grid h-7 w-7 place-items-center rounded-full border border-line text-xs font-bold text-ink-soft hover:border-signal hover:text-signal disabled:opacity-50"
            >
              {removing ? <Spinner /> : "✕"}
            </button>
          ) : null}
        </div>
        {item.note ? <p className="mt-1 text-sm leading-relaxed text-ink-soft">{item.note}</p> : null}
      </div>
    </li>
  );
}

export function ItineraryView({ itinerary, constraints, nameOf, changedLegIds, rescuedItemIds, onRemove, removingId = null }: {
  itinerary: Itinerary;
  constraints: CompareConstraints;
  nameOf: (id: string) => string;
  changedLegIds: Set<string>;
  rescuedItemIds?: Set<string>;
  /** Remove a sightseeing or food stop (re-priced on the server). Omit to hide the buttons. */
  onRemove?: (item: ItineraryItem) => void;
  removingId?: string | null;
}) {
  const { t } = useI18n();
  const days = Array.from(new Set([...itinerary.items.map((i) => i.day), ...itinerary.legs.map((l) => l.day)])).sort((a, b) => a - b);
  if (days.length === 0) return <p className="text-ink-soft">{t.plan.emptyPlan}</p>;

  return (
    <div className="space-y-6">
      {days.map((day) => {
        const items = itinerary.items.filter((i) => i.day === day);
        const legs = itinerary.legs.filter((l) => l.day === day);
        const order = stopOrder(itinerary, day);
        const stopOf = (id: string | null) => (id ? order.indexOf(id) + 1 || null : null);
        const dayTransport = legs.reduce((s, l) => s + l.costInr, 0);
        return (
          <section key={day} aria-labelledby={`day-${day}`}>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 border-b border-line/70 pb-2">
              <h3 id={`day-${day}`} className="text-xl font-extrabold text-ink">
                {t.plan.day(day)}
              </h3>
              <span className="text-sm font-medium tabular-nums text-ink-soft">
                {t.plan.daySummary(items.length, legs.length, formatInr(dayTransport))}
              </span>
            </div>
            <ol>
              {rowsForDay(items, legs).map((r) =>
                r.type === "item" ? (
                  <ItemRow key={r.item.id} item={r.item} stop={stopOf(r.item.placeLandmarkId)} rescued={rescuedItemIds?.has(r.item.id) ?? false} onRemove={onRemove} removing={removingId === r.item.id} busy={removingId !== null} />
                ) : (
                  <LegRow key={r.leg.id} leg={r.leg} constraints={{ ...constraints, city: itinerary.city }} nameOf={nameOf} highlighted={changedLegIds.has(r.leg.id)} />
                ),
              )}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
