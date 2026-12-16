import "server-only";
import type { AtlasState } from "@/features/explore/atlas";
import type { Locale } from "../config";
import { MESSAGES } from "../messages";
import type { AtlasEnglish } from "./display";
import { atlasHi } from "./hi";
import { atlasKn } from "./kn";
import { atlasMr } from "./mr";
import { atlasTa } from "./ta";
import { atlasTe } from "./te";
import type { AtlasText } from "./types";

const TEXT: Partial<Record<Locale, AtlasText>> = { hi: atlasHi, kn: atlasKn, ta: atlasTa, te: atlasTe, mr: atlasMr };
const MONTH = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g;
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Oct–Mar (snow: Dec–Feb)" with month names and the note word in the UI language. */
export function localBestTime(bestTime: string, locale: Locale): string {
  const text = TEXT[locale];
  if (!text) return bestTime;
  const short = MESSAGES[locale].names.monthsShort;
  return bestTime.replace(MONTH, (m) => short[EN_MONTHS.indexOf(m)] ?? m).replace(/\bsnow\b/, text.snow);
}

/** Same arrays, same length: else keep English so a partial translation never shifts items. */
function same(en: string[], local: string[] | undefined): string[] {
  return local && local.length === en.length ? local : en;
}

/**
 * The atlas in the UI language. Ids, English state and city names, coordinates and `live`
 * stay as they are (they are keys for saves, links and search); display text is swapped and the
 * English originals ride along under `en`. Missing translations fall back to English.
 */
export function localizeStates(states: AtlasState[], locale: Locale): AtlasState[] {
  const text = TEXT[locale];
  if (!text) return states;
  return states.map((s) => {
    const tr = text.states[s.id];
    const en: AtlasEnglish = { capital: s.capital, bestTime: s.bestTime, tip: s.tip, famousFor: s.famousFor, foods: s.foods, festivals: s.festivals };
    const base = { ...s, en, bestTime: localBestTime(s.bestTime, locale), languages: s.languages.map((l) => text.langs[l] ?? l) };
    if (!tr) return base;
    return {
      ...base,
      capital: tr.capital,
      tagline: tr.tagline,
      famousFor: same(s.famousFor, tr.famousFor),
      foods: same(s.foods, tr.foods),
      festivals: same(s.festivals, tr.festivals),
      funFact: tr.funFact,
      tip: s.tip ? (tr.tip ?? s.tip) : null,
      cities: s.cities.map((c, i) => {
        const pair = tr.cities.length === s.cities.length ? tr.cities[i] : undefined;
        return pair ? { ...c, label: pair[0], blurb: pair[1] } : c;
      }),
    };
  });
}
