import type { City, Constraints, Language, Preference, SafetyPref, TimeSlot } from "@/lib/schemas";
import { cityIn } from "@/lib/seed/cities";
import { devanagariToLatin } from "@/lib/seed/translit";
import { extractTripIntent } from "./tripIntent";

/**
 * Rule-based parser used when no LLM is available (or it fails).
 * Pure: no I/O. Landmark IDs are left null — parse.ts resolves them in code.
 *
 * Duration rule (documented): "kal"/"aaj" say WHEN, not how long. With no
 * explicit duration a trip request defaults to 2 days (matches the Priya
 * story: "₹3,000 for two days"); a single A→B route request defaults to 1.
 */

const WORD_NUM: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, saat: 7,
  a: 1, an: 1,
};

const HINGLISH_WORDS = [
  "hai", "hain", "chahiye", "chahte", "kal", "aaj", "ghoomna", "ghumna", "ghoomne", "ghumne", "jana", "jaana",
  "mujhe", "hume", "humein", "hum", "kya", "kaise", "kitna", "sasta", "sabse", "raat", "subah", "shaam", "din",
  "ko", "se", "tak", "mein", "aur", "bhi", "wala", "wali", "karna", "dekhna", "khana", "baje", "akela", "akeli",
  "dost", "log", "jaldi", "yaar", "accha", "theek", "nahi", "ladki", "ladkiyan", "dopahar",
];

const INTEREST_RULES: Array<{ tag: string; re: RegExp }> = [
  { tag: "food", re: /\b(food|foodie|khana|khaana|eat|eating|biryani|dosa|idli|street food|restaurants?|dinner|lunch|breakfast)\b/ },
  { tag: "history", re: /\b(history|historic(al)?|heritage|palace|palaces|fort|museums?|itihas|monuments?)\b/ },
  { tag: "shopping", re: /\b(shopping|shop|market|markets|bazaar|bazar|mall|malls)\b/ },
  { tag: "nature", re: /\b(nature|parks?|lakes?|gardens?|greenery|hiking|trek)\b/ },
  { tag: "nightlife", re: /\b(nightlife|night life|pubs?|bars?|clubs?|clubbing|party|brewery|breweries)\b/ },
  { tag: "spiritual", re: /\b(temples?|mandir|mandirs|spiritual|iskcon|church|mosque|masjid|darshan)\b/ },
  { tag: "cafes", re: /\b(cafes?|caf[eé]s?|coffee|chai)\b/ },
  { tag: "culture", re: /\b(culture|cultural|art|arts|gallery|galleries)\b/ },
];

const ROUTE_STOP_BEFORE = new Set([
  "i", "we", "me", "mujhe", "hume", "humein", "want", "wanna", "need", "have", "go", "going", "get", "travel", "travelling",
  "traveling", "how", "kaise", "best", "way", "route", "ride", "cab", "a", "the", "my", "from", "please", "pls", "reach",
  "hai", "kal", "aaj", "tonight", "today", "tomorrow", "and", "then", "also", "is", "what", "cheapest", "fastest", "safest",
  "cheap", "safe", "option", "options", "jana", "jaana", "chahiye", "planning", "plan", "trip",
]);
const ROUTE_STOP_AFTER = new Set([
  "at", "by", "around", "before", "after", "tonight", "today", "tomorrow", "kal", "aaj", "cheapest", "fastest", "safest",
  "cheap", "safe", "with", "for", "under", "budget", "on", "ko", "ke", "ki", "mein", "jana", "jaana", "hai", "chahiye",
  "please", "pls", "using", "via", "tak", "raat", "subah", "shaam", "sham", "in", "and", "option", "options", "route", "within",
  "max", "rs", "inr", "is", "kaise", "kitna", "sabse", "sasta", "jaldi", "quickly", "fast", "asap", "alone", "solo",
]);

export function slotForTime(hhmm: string): TimeSlot {
  const h = Number(hhmm.slice(0, 2));
  if (h >= 5 && h < 7) return "early_morning";
  if (h >= 7 && h < 11) return "morning_peak";
  if (h >= 11 && h < 16) return "midday";
  if (h >= 16 && h < 20) return "evening_peak";
  if (h >= 20 && h < 23) return "night";
  return "late_night";
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function normalizeText(text: string): string {
  return devanagariToLatin(text)
    .toLowerCase()
    .replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x0966))
    .replace(/₹\s*/g, " rs ")
    .replace(/(\d),(\d{3})/g, "$1$2")
    .replace(/(\d),(\d{3})/g, "$1$2")
    .replace(/[“”"]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function toNum(raw: string): number | null {
  if (/^\d+$/.test(raw)) return Number(raw);
  return WORD_NUM[raw] ?? null;
}

export function parseDays(t: string): number | null {
  const m = t.match(/\b(\d+|one|two|three|four|five|six|seven|ek|do|teen|chaar|char|paanch|panch|chhe|saat)\s*-?\s*(days?|din|dino|dinon|nights?)\b/);
  if (m) {
    const n = toNum(m[1]);
    if (n) return Math.min(7, Math.max(1, m[2].startsWith("night") ? n + 1 : n));
  }
  if (/\b(weekend)\b/.test(t)) return 2;
  if (/\b(a|one|ek|1)\s*week\b/.test(t)) return 7;
  if (/\b(day trip|one day|ek din|full day|half day)\b/.test(t)) return 1;
  return null;
}

function scaleAmount(num: string, suffix: string | undefined): number {
  const n = Number(num);
  if (!suffix) return Math.round(n);
  if (/^(k|thousand|hazaar|hazar|hajar)$/.test(suffix)) return Math.round(n * 1000);
  if (/^(l|lakh|lac)$/.test(suffix)) return Math.round(n * 100000);
  return Math.round(n);
}

export function parseBudget(t: string, partySize = 1): number | null {
  const amt = String.raw`(\d+(?:\.\d+)?)(?:\s*(k|thousand|hazaar|hazar|hajar|lakh|lac))?\b`;
  const currency = String.raw`(?:rs\.?|inr|rupees?|rupaye?)`;
  const patterns = [
    // "3k each", "rs 3000 per person", "3000 rupees each"
    new RegExp(String.raw`\b${amt}(?:\s*${currency})?\s+(each|per person)\b`),
    // "budget 3000", "budget of rs 3k", "under 2000", "within ₹1500"
    new RegExp(String.raw`(?:\b(?:budget|under|within|max(?:imum)?|upto|up to|below|less than|only|bas)\b|बजट)\s*(?:is|of|hai|:)?\s*${currency}?\s*${amt}`),
    // "rs 3000", "₹3k" (₹ is normalised to "rs")
    new RegExp(String.raw`\b(?:rs\.?|inr)\s*${amt}`),
    // "3000 rs", "3k rupees", "2000 mein"
    new RegExp(String.raw`\b${amt}\s*(?:${currency}|bucks|ka budget|budget|mein)\b`),
    // bare "3k"
    /\b(\d+(?:\.\d+)?)\s*(k)\b/,
  ];
  for (const re of patterns) {
    const m = t.match(re);
    if (m) {
      const v = scaleAmount(m[1], m[2]) * (m[3] ? partySize : 1);
      return v > 0 && v <= 1_000_000 ? v : null;
    }
  }
  return null;
}

export function parseTime(t: string): { departAt: string | null; timeSlot: TimeSlot | null } {
  const isEvening = /\b(raat|night|tonight|shaam|sham|evening)\b/.test(t);
  const isMorning = /\b(subah|morning|savere|sawere)\b/.test(t);
  const isAfternoon = /\b(dopahar|afternoon|noon)\b/.test(t);

  // 22:00 / 9:30 pm
  let m = t.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\s*(am|pm|a\.m\.|p\.m\.)?(?!\d)/);
  let hour: number | null = null;
  let minute = 0;
  let ampm: string | undefined;
  if (m) {
    hour = Number(m[1]);
    minute = Number(m[2]);
    ampm = m[3];
  } else {
    m = t.match(/\b(1[0-2]|0?[1-9])\s*(am|pm|a\.m\.|p\.m\.|baje|o'?clock)\b/);
    if (m) {
      hour = Number(m[1]);
      ampm = m[2];
    }
  }
  if (hour !== null) {
    const pm = ampm?.startsWith("p");
    const am = ampm?.startsWith("a");
    if (pm && hour < 12) hour += 12;
    else if (am && hour === 12) hour = 0;
    else if (!pm && !am && hour < 12) {
      // "raat 10 baje" / "shaam 6 baje"; bare "9 baje" stays morning-ish only with subah
      if (isEvening && hour >= 5) hour += 12;
      else if (isEvening && hour <= 4) hour = hour === 12 ? 0 : hour; // raat 2 baje → 02:00
      else if (isAfternoon && hour < 6) hour += 12;
      else if (!isMorning && hour >= 1 && hour <= 6) hour += 12; // "at 5" → 17:00
    }
    if (hour === 24) hour = 0;
    const departAt = `${pad(hour)}:${pad(minute)}`;
    return { departAt, timeSlot: slotForTime(departAt) };
  }
  if (/\b(late night|midnight|aadhi raat)\b/.test(t)) return { departAt: null, timeSlot: "late_night" };
  if (isEvening && /\b(raat|night|tonight)\b/.test(t)) return { departAt: null, timeSlot: "night" };
  if (isEvening) return { departAt: null, timeSlot: "evening_peak" };
  if (/\b(early morning|subah subah|sunrise)\b/.test(t)) return { departAt: null, timeSlot: "early_morning" };
  if (isMorning) return { departAt: null, timeSlot: "morning_peak" };
  if (isAfternoon) return { departAt: null, timeSlot: "midday" };
  return { departAt: null, timeSlot: null };
}

export function parsePreference(t: string): Preference {
  if (/\b(cheapest|cheap|cheaper|sasta|sasti|saste|sabse kam|kam paise|kam kharcha|low cost|budget[- ]friendly|affordable|economical)\b/.test(t)) return "cheapest";
  if (/\b(fastest|fast|quick|quickest|jaldi|jaldi se|asap|in a hurry|hurry)\b/.test(t)) return "fastest";
  if (/\b(green|greenest|eco|eco[- ]friendly|co2|carbon|environment|sustainable)\b/.test(t)) return "greenest";
  if (/\b(safest)\b/.test(t)) return "safest";
  return "balanced";
}

export function parseSafety(t: string): SafetyPref {
  return /\b(safe|safest|safety|secure|surakshit|suraksha)\b|सुरक्षित|सुरक्षा/.test(t) ? "high" : "standard";
}

export function detectLanguage(raw: string, t: string): Language {
  if (/[ऀ-ॿ]/.test(raw)) return "hi";
  const words = t.split(/[^a-z]+/).filter(Boolean);
  return words.some((w) => HINGLISH_WORDS.includes(w)) ? "hinglish" : "en";
}

export function parseInterests(t: string): string[] {
  return INTEREST_RULES.filter((r) => r.re.test(t)).map((r) => r.tag).slice(0, 6);
}

export function parsePartySize(t: string): number {
  let n: number | null = null;
  let m = t.match(/\b(\d+|two|three|four|five|six|do|teen|chaar|char|paanch)\s*(people|persons|person|friends|log|logon|of us|pax|travellers|travelers|girls|boys|ladkiyan|dost)\b/);
  if (m) {
    const k = toNum(m[1]);
    const inclusive = /\b(we are|we're|hum|of us|group of)\b/.test(t);
    if (k) n = /friends|dost/.test(m[2]) && !inclusive ? k + 1 : k;
  }
  if (n === null) {
    m = t.match(/\b(?:we are|we're|hum|group of)\s*(\d+|two|three|four|five|six|do|teen|chaar|paanch)\b/);
    if (m) n = toNum(m[1]);
  }
  if (n === null && /\b(couple|with my (friend|partner|sister|brother|wife|husband|gf|bf)|with a friend|dost ke saath|hum dono|we both|two of us)\b/.test(t)) n = 2;
  if (n === null) n = 1;
  return Math.min(6, Math.max(1, n));
}

export function parseWomenOnly(t: string): boolean {
  const group = String.raw`(?:ladki(?:yan|yon)?|girls?|females?|ladies|lady|women)`;
  return new RegExp(String.raw`\b(?:(?:only|sirf|with)\s+${group}|${group}(?:[- ]only|\s+ke saath))\b`).test(t);
}

/**
 * The destination's city wins ("Hyderabad to Varanasi" → varanasi), then the city a
 * directional phrase names ("sightseeing in Pune"), then any city named, then the app's hint.
 */
export function parseCity(t: string, hint: City | null, destinationText: string | null = null): City {
  return cityIn(destinationText) ?? cityIn(extractTripIntent(t).destinationText) ?? cityIn(t) ?? hint ?? "bengaluru";
}

function cleanPlace(words: string[]): string | null {
  const s = words.join(" ").replace(/[^a-z0-9 '&.-]/g, "").trim();
  return s.length >= 2 ? s : null;
}

/** "from A to B", "A to B", "A se B (tak)". Returns free text, never IDs. */
export function parseRoute(t: string): { originText: string | null; destinationText: string | null } {
  const clauses = t.split(/[,;!?]|\.(?!\d)/);
  for (const clause of clauses) {
    const words = clause.trim().split(/\s+/).filter(Boolean);
    for (let idx = 1; idx < words.length - 1; idx++) {
      if (words[idx] !== "to" && words[idx] !== "se") continue;
      // a "to" right after a verb ("want to", "going to") is not a route connector unless "from" exists
      const fromIdx = words.lastIndexOf("from", idx);
      const before: string[] = [];
      const start = fromIdx >= 0 ? fromIdx + 1 : 0;
      for (let i = idx - 1; i >= start && before.length < 4; i--) {
        if (fromIdx < 0 && ROUTE_STOP_BEFORE.has(words[i])) break;
        before.unshift(words[i]);
      }
      const after: string[] = [];
      for (let i = idx + 1; i < words.length && after.length < 4; i++) {
        const w = words[i];
        if (ROUTE_STOP_AFTER.has(w) || /^\d/.test(w)) break;
        after.push(w);
      }
      const origin = cleanPlace(before);
      const dest = cleanPlace(after);
      if (dest && origin) return { originText: origin, destinationText: dest };
      if (dest && words[idx] === "to" && ["go", "going", "reach", "get"].includes(words[idx - 1] ?? "")) {
        return { originText: null, destinationText: dest };
      }
    }
  }
  return { originText: null, destinationText: null };
}

export function fallbackParse(text: string, cityHint: City | null = null): Constraints {
  const t = normalizeText(text);
  const route = parseRoute(t);
  const arrivalAirport = t.match(/\b(?:land(?:ing)?|arriv(?:e|ing))\s+at\s+(?:the\s+)?((?:[a-z][a-z'-]*\s+){0,4}airport)\b/)?.[1];
  const originText = arrivalAirport ?? route.originText;
  const interestText = [originText, route.destinationText].reduce<string>((rest, place) => place ? rest.replace(place, " ") : rest, t);
  const time = parseTime(t);
  const partySize = parsePartySize(t);
  const isRoute = originText !== null && route.destinationText !== null;
  return {
    city: parseCity(t, cityHint, route.destinationText),
    originText,
    destinationText: route.destinationText,
    originLandmarkId: null,
    destinationLandmarkId: null,
    days: parseDays(t) ?? (isRoute ? 1 : 2),
    budgetInr: parseBudget(t, partySize),
    partySize,
    departAt: time.departAt,
    timeSlot: time.timeSlot,
    preference: parsePreference(t),
    safety: parseSafety(t),
    language: detectLanguage(text, t),
    interests: parseInterests(interestText),
    womenOnlyCompanions: parseWomenOnly(t),
  };
}
