"use client";

import type { City } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";
import { useI18n } from "@/i18n/client";
import { cityName } from "@/i18n/names";

export const CITY_EMOJI: Record<City, string> = {
  bengaluru: "🌳",
  delhi: "🏛️",
  mumbai: "🌊",
  hyderabad: "🍛",
  chennai: "🏖️",
  kolkata: "🚋",
  jaipur: "🏰",
  agra: "🕌",
  varanasi: "🪔",
  goa: "🏝️",
  mysuru: "👑",
  pune: "🏯",
  kochi: "⛵",
  udaipur: "🛶",
  amritsar: "🙏",
  rishikesh: "🧘",
  puducherry: "🥐",
  ahmedabad: "🪁",
  lucknow: "🍢",
  chandigarh: "🌹",
  ooty: "🚂",
  shimla: "🏔️",
  manali: "❄️",
  darjeeling: "🍵",
  jodhpur: "🔵",
  jaisalmer: "🐪",
  hampi: "🪨",
  madurai: "🛕",
  thiruvananthapuram: "🌴",
  bhubaneswar: "⛩️",
  guwahati: "🦏",
  indore: "🍛",
  visakhapatnam: "⚓",
  srinagar: "🛶",
  leh: "☸️",
};

export const LIVE_CITIES = Object.keys(CITY_INFO) as City[];

/** Horizontal, scrollable radio group of the seeded cities. */
export function CityChips({ value, onChange, label }: { value: City; onChange: (c: City) => void; label?: string }) {
  const { t } = useI18n();
  return (
    // min-w-0: a fieldset otherwise grows to fit every chip, widening the page instead of scrolling the row.
    <fieldset className="min-w-0">
      <legend className="mb-1 block text-sm font-medium text-ink-soft">{label ?? t.ui.city}</legend>
      {/* relative: keeps the visually hidden radios inside the scroll row, so they can't widen the page. */}
      <div className="no-scrollbar relative -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {LIVE_CITIES.map((c, i) => {
          const active = c === value;
          return (
            <label
              key={c}
              style={{ "--i": i } as React.CSSProperties}
              className={`sj-pop press flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-sm font-bold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-metro ${
                active ? "border-ink bg-auto text-on-auto shadow-[3px_3px_0_0_var(--color-ink)]" : "border-line bg-card text-ink-soft hover:border-metro hover:text-metro"
              }`}
            >
              <input type="radio" className="sr-only" name="sj-city" value={c} checked={active} onChange={() => onChange(c)} />
              <span aria-hidden>{CITY_EMOJI[c]}</span>
              {cityName(t, c, CITY_INFO[c].label)}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
