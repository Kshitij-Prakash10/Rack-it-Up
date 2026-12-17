"use client";

import Link from "next/link";
import { ViewTransition } from "react";
import type { Constraints, Itinerary, ItineraryItem, Leg } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { ModeIcon, PinIcon } from "../icons";
import { stopOrder } from "../map/tripStops";
import { EstBadge } from "../ui";
import { formatCo2, formatInr, formatMinutes, MODE_META } from "../format";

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

function LegRow({ leg, constraints, nameOf, highlighted, onHoverLandmark }: {
  leg: Leg;
  constraints: LegConstraints;
  nameOf: (id: string) => string;
  highlighted: boolean;
  onHoverLandmark?: (id: string | null) => void;
}) {
  const { t } = useI18n();
  const meta = MODE_META[leg.chosenMode];
  return (
    <li
      data-leg-changed={highlighted ? "true" : undefined}
      className="relative pl-11"
      onMouseEnter={() => onHoverLandmark?.(leg.fromLandmarkId)}
      onMouseLeave={() => onHoverLandmark?.(null)}
    >
      <span aria-hidden className="absolute bottom-0 left-[17px] top-0 w-[5px] rounded" style={{ background: meta.color }} />
      <ViewTransition name={`leg-${leg.fromLandmarkId}-${leg.toLandmarkId}`} share="morph" default="none">
        <div className={`my-1 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-3 py-2 text-sm transition-colors ${highlighted ? "diff-in bg-leaf-soft ring-1 ring-leaf/40" : "bg-paper"}`}>
          <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: meta.color, color: meta.text }}>
            <ModeIcon mode={leg.chosenMode} size={13} />
            {leg.chosenLabel}
          </span>
          <span className="font-semibold">{formatInr(leg.costInr)}</span>
          {leg.chosenMode !== "walk" ? <EstBadge /> : null}
          <span className="text-ink-soft">{formatMinutes(leg.minutes)}</span>
          <span className="text-ink-soft">{formatCo2(leg.co2g)} CO2</span>
          <span className="text-ink-soft">{leg.departAt}</span>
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
      </ViewTransition>
    </li>
  );
}

/** `stop` is the place's number on the trip map. */
function ItemRow({
  item,
  stop,
  active,
  onHoverLandmark,
}: {
  item: ItineraryItem;
  stop: number | null;
  active: boolean;
  onHoverLandmark?: (id: string | null) => void;
}) {
  const { t } = useI18n();
  const landmarkId = item.placeLandmarkId;
  return (
    <li
      id={landmarkId ? `stop-${landmarkId}` : undefined}
      tabIndex={landmarkId ? 0 : undefined}
      onMouseEnter={() => landmarkId && onHoverLandmark?.(landmarkId)}
      onMouseLeave={() => landmarkId && onHoverLandmark?.(null)}
      onFocus={() => landmarkId && onHoverLandmark?.(landmarkId)}
      onBlur={() => landmarkId && onHoverLandmark?.(null)}
      className={`relative scroll-mt-24 rounded-xl pl-11 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-metro ${active ? "bg-metro-soft/55" : ""}`}
    >
      <span aria-hidden className="absolute bottom-0 left-[18px] top-0 w-[3px] bg-metro/20" />
      <span
        aria-hidden
        className={`absolute left-[7px] top-4 z-10 grid h-[25px] w-[25px] place-items-center rounded-full border-[3px] text-[11px] font-extrabold leading-none transition-colors ${
          active ? "border-auto bg-metro text-white" : "border-ink bg-card text-ink"
        }`}
      >
        {stop ?? <PinIcon size={12} />}
      </span>
      <div className="py-2.5 pr-2">
        <p className="text-xs font-medium text-ink-soft">{t.slots[item.timeSlot] ?? item.timeSlot}</p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h4 className="text-[16px] font-semibold leading-snug">{item.title}</h4>
          {item.estCostInr !== null ? (
            <span className="inline-flex items-center gap-1.5 text-sm">
              <span className="font-semibold">{item.estCostInr === 0 ? t.plan.free : formatInr(item.estCostInr)}</span>
              {item.costEstimated && item.estCostInr !== 0 ? <EstBadge /> : null}
            </span>
          ) : null}
        </div>
        {item.note ? <p className="mt-0.5 text-sm text-ink-soft">{item.note}</p> : null}
      </div>
    </li>
  );
}

export function ItineraryView({
  itinerary,
  constraints,
  nameOf,
  changedLegIds,
  activeLandmarkId = null,
  onHoverLandmark,
}: {
  itinerary: Itinerary;
  constraints: CompareConstraints;
  nameOf: (id: string) => string;
  changedLegIds: Set<string>;
  activeLandmarkId?: string | null;
  onHoverLandmark?: (id: string | null) => void;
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
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <h3 id={`day-${day}`} className="text-xl font-extrabold">
                {t.plan.day(day)}
              </h3>
              <span className="text-sm text-ink-soft">
                {t.plan.daySummary(items.length, legs.length, formatInr(dayTransport))}
              </span>
            </div>
            <ol>
              {rowsForDay(items, legs).map((r) =>
                r.type === "item" ? (
                  <ItemRow
                    key={r.item.id}
                    item={r.item}
                    stop={stopOf(r.item.placeLandmarkId)}
                    active={Boolean(activeLandmarkId && r.item.placeLandmarkId === activeLandmarkId)}
                    onHoverLandmark={onHoverLandmark}
                  />
                ) : (
                  <LegRow
                    key={r.leg.id}
                    leg={r.leg}
                    constraints={{ ...constraints, city: itinerary.city }}
                    nameOf={nameOf}
                    highlighted={changedLegIds.has(r.leg.id)}
                    onHoverLandmark={onHoverLandmark}
                  />
                ),
              )}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
