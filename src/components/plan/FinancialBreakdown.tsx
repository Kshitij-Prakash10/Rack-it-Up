"use client";

import type { Itinerary } from "@/lib/schemas";
import type { Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { formatInr } from "../format";

export type BreakdownKey = "transport" | "stay" | "food" | "activities";

export interface BreakdownSegment {
  key: BreakdownKey;
  amountInr: number;
  /** Exact integer percentage (0..100) of totalInr for display. */
  pct: number;
}

const LABELS: Record<Locale, Record<BreakdownKey, string> & { heading: string; empty: string }> = {
  en: { heading: "Cost breakdown", transport: "Transport", stay: "Stay", food: "Food", activities: "Activities & entry", empty: "No estimated costs yet." },
  hi: { heading: "खर्च का विवरण", transport: "यातायात", stay: "ठहरना", food: "खाना", activities: "गतिविधियाँ व प्रवेश", empty: "अभी कोई अनुमानित खर्च नहीं।" },
  kn: { heading: "ವೆಚ್ಚದ ವಿವರ", transport: "ಸಾರಿಗೆ", stay: "ವಸತಿ", food: "ಆಹಾರ", activities: "ಚಟುವಟಿಕೆ ಮತ್ತು ಪ್ರವೇಶ", empty: "ಇನ್ನೂ ಅಂದಾಜು ವೆಚ್ಚವಿಲ್ಲ." },
  ta: { heading: "செலவு விவரம்", transport: "போக்குவரத்து", stay: "தங்குமிடம்", food: "உணவு", activities: "செயல்பாடுகள் & நுழைவு", empty: "மதிப்பிடப்பட்ட செலவு இல்லை." },
  te: { heading: "ఖర్చు విభజన", transport: "రవాణా", stay: "వసతి", food: "ఆహారం", activities: "కార్యక్రమాలు & ప్రవేశం", empty: "ఇంకా అంచనా ఖర్చు లేదు." },
  mr: { heading: "खर्चाचा तपशील", transport: "वाहतूक", stay: "निवास", food: "जेवण", activities: "उपक्रम व प्रवेश", empty: "अजून अंदाजित खर्च नाही." },
};

const STYLE: Record<BreakdownKey, { bg: string; dot: string }> = {
  transport: { bg: "bg-metro", dot: "bg-metro" },
  stay: { bg: "bg-auto", dot: "bg-auto" },
  food: { bg: "bg-bus", dot: "bg-bus" },
  activities: { bg: "bg-leaf", dot: "bg-leaf" },
};

/**
 * Pure: split `itinerary.totals` into exact segments that always sum to `totals.totalInr`.
 * Sub-categories (stay, food) are only emitted when present and strictly reconciled against
 * `totals.activitiesInr` so summary, receipt, and breakdown always agree to the rupee.
 */
export function computeBreakdown(itinerary: Itinerary, partySize: number): BreakdownSegment[] {
  const { totalInr, transportInr, activitiesInr } = itinerary.totals;
  if (totalInr <= 0) return [];

  const party = Math.max(1, Math.round(partySize));
  let stayRaw = 0;
  let foodRaw = 0;
  for (const item of itinerary.items) {
    const cost = item.estCostInr ?? 0;
    if (cost <= 0) continue;
    if (item.kind === "stay") stayRaw += cost;
    else if (item.kind === "food") foodRaw += cost;
  }
  const stayInr = Math.round(stayRaw * party);
  const foodInr = Math.round(foodRaw * party);

  const raw: Array<{ key: BreakdownKey; amountInr: number }> = [];
  if (transportInr > 0) raw.push({ key: "transport", amountInr: transportInr });

  if (activitiesInr > 0) {
    if (stayInr + foodInr <= activitiesInr && (stayInr > 0 || foodInr > 0)) {
      const restActivities = activitiesInr - stayInr - foodInr;
      if (stayInr > 0) raw.push({ key: "stay", amountInr: stayInr });
      if (foodInr > 0) raw.push({ key: "food", amountInr: foodInr });
      if (restActivities > 0) raw.push({ key: "activities", amountInr: restActivities });
    } else {
      raw.push({ key: "activities", amountInr: activitiesInr });
    }
  }

  return raw.map((seg) => ({
    ...seg,
    pct: Math.round((seg.amountInr / totalInr) * 100),
  }));
}

export function FinancialBreakdown({ itinerary, partySize }: { itinerary: Itinerary; partySize: number }) {
  const { locale } = useI18n();
  const l = LABELS[locale];
  const segments = computeBreakdown(itinerary, partySize);
  const total = itinerary.totals.totalInr;

  if (segments.length === 0) {
    return <p className="mt-3 text-xs text-ink-soft">{l.empty}</p>;
  }

  const ariaLabel = `${l.heading}: ${segments.map((s) => `${l[s.key]} ${formatInr(s.amountInr)} (${s.pct}%)`).join(", ")}`;

  return (
    <div className="mt-3 space-y-2.5">
      <div
        role="img"
        aria-label={ariaLabel}
        className="flex h-3 w-full overflow-hidden rounded-full bg-paper ring-1 ring-line/60"
      >
        {segments.map((seg) => {
          const widthPct = (seg.amountInr / total) * 100;
          return (
            <div
              key={seg.key}
              className={`h-full first:rounded-l-full last:rounded-r-full ${STYLE[seg.key].bg}`}
              style={{ width: `${Math.max(2, widthPct)}%` }}
              title={`${l[seg.key]}: ${formatInr(seg.amountInr)} (${seg.pct}%)`}
            />
          );
        })}
      </div>

      <dl className="grid grid-cols-2 gap-2 text-sm">
        {segments.map((seg) => (
          <div key={seg.key} className="rounded-xl border border-line/70 bg-paper px-3 py-2">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-soft">
              <span aria-hidden className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${STYLE[seg.key].dot}`} />
              <span className="truncate">{l[seg.key]}</span>
            </dt>
            <dd className="mt-0.5 flex items-baseline justify-between gap-1 tabular-nums">
              <span className="font-bold text-ink">{formatInr(seg.amountInr)}</span>
              <span className="text-xs font-semibold text-ink-soft">{seg.pct}%</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
