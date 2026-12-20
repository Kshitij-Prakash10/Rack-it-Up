"use client";

import type { Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { formatInr, formatInrRange } from "../format";

export interface MeterLayout {
  scaleMin: number;
  scaleMax: number;
  bandLeftPct: number;
  bandWidthPct: number;
  quotePct: number;
  position: "below" | "within" | "above";
  /** Positive when above expectedMax, negative when below expectedMin, 0 when within range. */
  diffInr: number;
}

const COPY: Record<Locale, { quote: string; expected: string; below: string; within: string; above: string; aria: (q: string, r: string, s: string) => string }> = {
  en: {
    quote: "Quote",
    expected: "Expected",
    below: "Below estimate",
    within: "Within estimate",
    above: "Above estimate",
    aria: (q, r, s) => `Fare range meter: quoted ${q}, expected ${r}, verdict ${s}.`,
  },
  hi: {
    quote: "माँगा किराया",
    expected: "अनुमान",
    below: "अनुमान से कम",
    within: "अनुमान के अंदर",
    above: "अनुमान से ज़्यादा",
    aria: (q, r, s) => `किराया मीटर: माँगा ${q}, अनुमानित ${r}, स्थिति ${s}।`,
  },
  kn: {
    quote: "ಕೇಳಿದ ದರ",
    expected: "ಅಂದಾಜು",
    below: "ಅಂದಾಜಿಗಿಂತ ಕಡಿಮೆ",
    within: "ಅಂದಾಜಿನ ಒಳಗೆ",
    above: "ಅಂದಾಜಿಗಿಂತ ಹೆಚ್ಚು",
    aria: (q, r, s) => `ದರ ಮೀಟರ್: ಕೇಳಿದ್ದು ${q}, ಅಂದಾಜು ${r}, ತೀರ್ಮಾನ ${s}.`,
  },
  ta: {
    quote: "கேட்ட தொகை",
    expected: "மதிப்பீடு",
    below: "மதிப்பீட்டை விடக் குறைவு",
    within: "மதிப்பீட்டிற்குள்",
    above: "மதிப்பீட்டை விட அதிகம்",
    aria: (q, r, s) => `கட்டண அளவுகோல்: கேட்டது ${q}, மதிப்பீடு ${r}, முடிவு ${s}.`,
  },
  te: {
    quote: "అడిగిన ఛార్జీ",
    expected: "అంచనా",
    below: "అంచనా కంటే తక్కువ",
    within: "అంచనా లోపల",
    above: "అంచనా కంటే ఎక్కువ",
    aria: (q, r, s) => `ఛార్జీ మీటర్: అడిగింది ${q}, అంచనా ${r}, ఫలితం ${s}.`,
  },
  mr: {
    quote: "मागितलेले भाडे",
    expected: "अंदाज",
    below: "अंदाजापेक्षा कमी",
    within: "अंदाजात",
    above: "अंदाजापेक्षा जास्त",
    aria: (q, r, s) => `भाडे मीटर: मागितले ${q}, अंदाज ${r}, निष्कर्ष ${s}.`,
  },
};

/** Pure: compute normalized [0..100] positions for the expected band and quoted marker. */
export function computeMeterLayout(expectedMin: number, expectedMax: number, quoted: number): MeterLayout {
  const lo = Math.max(0, Math.min(expectedMin, expectedMax));
  const hi = Math.max(lo, expectedMax);
  const q = Math.max(0, quoted);

  const rawMin = Math.min(lo, q);
  const rawMax = Math.max(hi, q, 1);
  const span = Math.max(10, rawMax - rawMin);
  const pad = Math.round(span * 0.12);
  const scaleMin = Math.max(0, rawMin - pad);
  const scaleMax = Math.max(scaleMin + 1, rawMax + pad);
  const totalSpan = scaleMax - scaleMin;

  const toPct = (v: number) => Math.max(0, Math.min(100, ((v - scaleMin) / totalSpan) * 100));
  const bandLeftPct = toPct(lo);
  const bandRightPct = toPct(hi);
  const bandWidthPct = Math.max(4, bandRightPct - bandLeftPct);
  const quotePct = toPct(q);

  let position: MeterLayout["position"] = "within";
  let diffInr = 0;
  if (q < lo) {
    position = "below";
    diffInr = q - lo;
  } else if (q > hi) {
    position = "above";
    diffInr = q - hi;
  }

  return { scaleMin, scaleMax, bandLeftPct, bandWidthPct, quotePct, position, diffInr };
}

export function FareRangeMeter({
  expectedMinInr,
  expectedMaxInr,
  quotedInr,
}: {
  expectedMinInr: number;
  expectedMaxInr: number;
  quotedInr: number;
}) {
  const { locale } = useI18n();
  const c = COPY[locale];
  const m = computeMeterLayout(expectedMinInr, expectedMaxInr, quotedInr);
  const rangeLabel = `~${formatInrRange(expectedMinInr, expectedMaxInr)}`;
  const quoteLabel = formatInr(quotedInr);
  const posText = m.position === "above" ? c.above : m.position === "below" ? c.below : c.within;
  const markerTone =
    m.position === "above"
      ? "border-signal bg-signal text-white"
      : m.position === "below"
        ? "border-metro bg-metro text-white"
        : "border-leaf bg-leaf text-white";

  // Keep the floating quote pill inside [12%, 88%] so it never clips at card edges.
  const labelLeftPct = Math.max(14, Math.min(86, m.quotePct));

  return (
    <div
      className="mt-3 rounded-xl border border-line/80 bg-card p-3"
      role="img"
      aria-label={c.aria(quoteLabel, rangeLabel, posText)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-ink-soft">
          {c.expected}: <strong className="tabular-nums text-ink">{rangeLabel}</strong>
        </span>
        <span className="rounded-full border border-line bg-paper px-2 py-0.5 font-bold tabular-nums text-ink">
          {posText}
          {m.diffInr !== 0 ? ` (${m.diffInr > 0 ? `+${formatInr(m.diffInr)}` : `−${formatInr(-m.diffInr)}`})` : ""}
        </span>
      </div>

      {/* Quote marker callout */}
      <div className="relative mt-6 h-8">
        <span
          className={`absolute -top-6 -translate-x-1/2 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-extrabold tabular-nums shadow-xs ${markerTone}`}
          style={{ left: `${labelLeftPct}%` }}
        >
          {c.quote}: {quoteLabel}
        </span>

        {/* Track */}
        <div className="relative top-2.5 h-3 w-full rounded-full bg-paper ring-1 ring-line">
          {/* Expected range band with subtle hatched texture so it stands out without colour alone */}
          <div
            className="absolute top-0 h-full rounded-full border-2 border-leaf bg-leaf-soft"
            style={{
              left: `${m.bandLeftPct}%`,
              width: `${m.bandWidthPct}%`,
              backgroundImage:
                "repeating-linear-gradient(135deg, transparent 0 4px, color-mix(in oklab, var(--color-leaf) 22%, transparent) 4px 6px)",
            }}
          />
          {/* Quote diamond marker */}
          <span
            aria-hidden
            className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[3px] border-2 border-card shadow-sm ${
              m.position === "above" ? "bg-signal" : m.position === "below" ? "bg-metro" : "bg-leaf"
            }`}
            style={{ left: `${m.quotePct}%` }}
          />
        </div>
      </div>

      <div className="mt-1 flex justify-between text-[11px] font-medium tabular-nums text-ink-soft">
        <span>{formatInr(m.scaleMin)}</span>
        <span>{formatInr(m.scaleMax)}</span>
      </div>
    </div>
  );
}
