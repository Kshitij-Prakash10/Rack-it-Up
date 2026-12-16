import type { Itinerary, ItineraryItem, Leg, Mode } from "@/lib/schemas";
import type { Messages } from "@/i18n/messages";
import { formatCo2, formatInr, formatMinutes, prettifyId } from "../../format";
import { budgetStatus, type BudgetStatus } from "../budget";
import type { ReceiptCopy } from "./copy";

/**
 * Pure receipt model and plain-text formatter. No I/O, no clock, no locale
 * guessing: the same plan and copy always give the same text.
 *
 * Money is read from the plan as computed by the planner (leg.costInr,
 * item.estCostInr, itinerary.totals). The only derived figure is the per-head
 * share, which is the plan's own totalInr divided by party size and rounded up
 * (Math.ceil, as the project rules ask for per-head splits).
 */

export interface ReceiptRow {
  key: string;
  kind: "item" | "leg";
  /** "HH:MM" for rides; a time-slot key (e.g. "morning_peak") for stops. */
  time: string;
  timeIsSlot: boolean;
  title: string;
  /** Stop: its landmark name (when it isn't already the title). Ride: "From → To". */
  place: string | null;
  mode: Mode | null;
  fareInr: number | null;
  estimated: boolean;
  minutes: number | null;
  co2g: number | null;
}

export interface ReceiptDay {
  day: number;
  rows: ReceiptRow[];
}

export interface ReceiptModel {
  city: Itinerary["city"];
  cityName: string;
  days: number;
  partySize: number;
  budgetInr: number | null;
  status: BudgetStatus;
  totals: Itinerary["totals"];
  /** Plan total ÷ party size, rounded up; null for one person. */
  perHeadInr: number | null;
  dayList: ReceiptDay[];
}

/** Put each ride between the stops it connects (same rule as the on-screen itinerary). */
function rowsForDay(items: ItineraryItem[], legs: Leg[]): Array<{ item: ItineraryItem } | { leg: Leg }> {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  const pending = [...legs];
  const rows: Array<{ item: ItineraryItem } | { leg: Leg }> = [];
  let here: string | null = null;
  for (const item of sorted) {
    const next = pending[0];
    if (next && item.placeLandmarkId && next.toLandmarkId === item.placeLandmarkId && (here === null || next.fromLandmarkId === here)) {
      rows.push({ leg: next });
      pending.shift();
    }
    rows.push({ item });
    if (item.placeLandmarkId) here = item.placeLandmarkId;
  }
  for (const leg of pending) rows.push({ leg });
  return rows;
}

export function buildReceipt(
  itinerary: Itinerary,
  opts: { partySize: number; budgetInr: number | null; nameOf: (id: string) => string },
): ReceiptModel {
  const partySize = Math.max(1, Math.round(opts.partySize));
  const { nameOf } = opts;
  const dayNums = Array.from(new Set([...itinerary.items.map((i) => i.day), ...itinerary.legs.map((l) => l.day)])).sort((a, b) => a - b);
  const dayList: ReceiptDay[] = dayNums.map((day) => {
    const raw = rowsForDay(
      itinerary.items.filter((i) => i.day === day),
      itinerary.legs.filter((l) => l.day === day),
    );
    const rows: ReceiptRow[] = raw.map((r) => {
      if ("leg" in r) {
        const { leg } = r;
        return {
          key: `leg-${leg.id}`,
          kind: "leg",
          time: leg.departAt,
          timeIsSlot: false,
          title: leg.chosenLabel,
          place: `${nameOf(leg.fromLandmarkId)} → ${nameOf(leg.toLandmarkId)}`,
          mode: leg.chosenMode,
          fareInr: leg.costInr,
          // Same rule as the itinerary view: every non-walk fare is an estimate.
          estimated: leg.chosenMode !== "walk",
          minutes: leg.minutes,
          co2g: leg.co2g,
        };
      }
      const { item } = r;
      const placeName = item.placeLandmarkId ? nameOf(item.placeLandmarkId) : null;
      return {
        key: `item-${item.id}`,
        kind: "item",
        time: item.timeSlot,
        timeIsSlot: true,
        title: item.title,
        place: placeName && placeName.toLowerCase() !== item.title.toLowerCase() ? placeName : null,
        mode: null,
        fareInr: item.estCostInr,
        estimated: item.costEstimated && item.estCostInr !== null && item.estCostInr !== 0,
        minutes: null,
        co2g: null,
      };
    });
    return { day, rows };
  });

  return {
    city: itinerary.city,
    cityName: prettifyId(itinerary.city),
    days: itinerary.days,
    partySize,
    budgetInr: opts.budgetInr,
    status: budgetStatus(itinerary.totals.totalInr, opts.budgetInr),
    totals: itinerary.totals,
    perHeadInr: partySize > 1 ? Math.ceil(itinerary.totals.totalInr / partySize) : null,
    dayList,
  };
}

export function statusText(status: BudgetStatus, t: Messages): string {
  switch (status.kind) {
    case "none":
      return t.totals.noBudget;
    case "exact":
      return t.totals.exact;
    case "under":
      return t.totals.under(formatInr(status.leftInr));
    case "over":
      return t.totals.over(formatInr(status.overInr));
  }
}

/** "₹40 ~₹ est." / "Free" / "" — the fare cell for one row. */
export function fareText(row: Pick<ReceiptRow, "fareInr" | "estimated" | "kind">, t: Messages): string {
  if (row.fareInr === null) return "";
  if (row.fareInr === 0 && row.kind === "item") return t.plan.free;
  return row.estimated ? `${formatInr(row.fareInr)} ${t.common.est}` : formatInr(row.fareInr);
}

export function timeText(row: Pick<ReceiptRow, "time" | "timeIsSlot">, t: Messages): string {
  return row.timeIsSlot ? (t.slots[row.time] ?? row.time) : row.time;
}

export function attributionText(t: Messages): string {
  const f = t.footer;
  return `${f.routing} © ${f.contributors} (OSRM) · ${f.weather}: Open-Meteo (CC BY 4.0) · ${f.tiles} © ${f.contributors} · ${f.fares}`;
}

/** Plain text for copy / share. Deterministic for a given model and copy. */
export function formatReceiptText(m: ReceiptModel, t: Messages, rc: ReceiptCopy): string {
  const lines: string[] = [];
  lines.push(`SmartJourney AI · ${rc.heading}`);
  lines.push(t.plan.heading(m.days, m.cityName));
  lines.push(`${rc.city}: ${m.cityName} · ${rc.days}: ${m.days} · ${rc.party}: ${m.partySize}`);
  lines.push("");

  for (const d of m.dayList) {
    lines.push(t.plan.day(d.day));
    for (const r of d.rows) {
      const parts = [r.title];
      if (r.place) parts.push(r.place);
      if (r.mode) parts.push(t.modes[r.mode]);
      const fare = fareText(r, t);
      if (fare) parts.push(fare);
      if (r.minutes !== null) parts.push(formatMinutes(r.minutes));
      if (r.co2g !== null) parts.push(`${formatCo2(r.co2g)} CO2`);
      lines.push(`  ${timeText(r, t)} · ${parts.join(" · ")}`);
    }
    lines.push("");
  }

  lines.push(`${t.totals.title}: ${formatInr(m.totals.totalInr)}`);
  lines.push(`  ${t.totals.activities}: ${formatInr(m.totals.activitiesInr)}`);
  lines.push(`  ${t.totals.transport}: ${formatInr(m.totals.transportInr)}`);
  if (m.perHeadInr !== null) lines.push(`  ${rc.perHead(m.partySize)}: ${formatInr(m.perHeadInr)} (${rc.perHeadNote})`);
  lines.push(`  ${rc.budget}: ${m.budgetInr !== null && m.budgetInr > 0 ? formatInr(m.budgetInr) : "—"} · ${statusText(m.status, t)}`);
  lines.push(`  ${rc.co2}: ${t.totals.co2Vs(formatCo2(m.totals.co2g), formatCo2(m.totals.co2AllCabG))}`);
  lines.push("");
  lines.push(t.totals.group(m.partySize));
  lines.push(t.totals.estimates);
  lines.push(rc.disclaimer);
  lines.push(attributionText(t));
  return lines.join("\n");
}
