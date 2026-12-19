import type { City } from "@/lib/schemas";
import { devanagariToLatin } from "./translit";

/** Supported cities: display name and the words people use for them (lowercase). Pure: no I/O. */
export const CITY_INFO: Record<City, { label: string; words: string[] }> = {
  bengaluru: { label: "Bengaluru", words: ["bengaluru", "bangalore", "bangaluru", "banglore", "blr"] },
  delhi: { label: "Delhi", words: ["delhi", "new delhi", "dilli", "ncr"] },
  mumbai: { label: "Mumbai", words: ["mumbai", "bombay"] },
  hyderabad: { label: "Hyderabad", words: ["hyderabad", "secunderabad", "hyd"] },
  chennai: { label: "Chennai", words: ["chennai", "madras"] },
  kolkata: { label: "Kolkata", words: ["kolkata", "calcutta"] },
  jaipur: { label: "Jaipur", words: ["jaipur"] },
  agra: { label: "Agra", words: ["agra"] },
  varanasi: { label: "Varanasi", words: ["varanasi", "banaras", "benaras", "benares", "kashi"] },
  goa: { label: "Goa", words: ["goa", "north goa", "south goa"] },
  mysuru: { label: "Mysuru", words: ["mysuru", "mysore"] },
  pune: { label: "Pune", words: ["pune", "poona"] },
  kochi: { label: "Kochi", words: ["kochi", "cochin", "ernakulam"] },
  udaipur: { label: "Udaipur", words: ["udaipur"] },
  amritsar: { label: "Amritsar", words: ["amritsar"] },
  rishikesh: { label: "Rishikesh", words: ["rishikesh"] },
  puducherry: { label: "Puducherry", words: ["puducherry", "pondicherry", "pondy"] },
  ahmedabad: { label: "Ahmedabad", words: ["ahmedabad", "amdavad"] },
  lucknow: { label: "Lucknow", words: ["lucknow"] },
  chandigarh: { label: "Chandigarh", words: ["chandigarh"] },
  ooty: { label: "Ooty", words: ["ooty", "udhagamandalam", "ootacamund"] },
  shimla: { label: "Shimla", words: ["shimla", "simla"] },
  manali: { label: "Manali", words: ["manali"] },
  darjeeling: { label: "Darjeeling", words: ["darjeeling"] },
  jodhpur: { label: "Jodhpur", words: ["jodhpur"] },
  jaisalmer: { label: "Jaisalmer", words: ["jaisalmer"] },
  hampi: { label: "Hampi", words: ["hampi", "hosapete", "hospet"] },
  madurai: { label: "Madurai", words: ["madurai"] },
  thiruvananthapuram: { label: "Thiruvananthapuram", words: ["thiruvananthapuram", "trivandrum"] },
  bhubaneswar: { label: "Bhubaneswar", words: ["bhubaneswar", "bhubaneshwar"] },
  guwahati: { label: "Guwahati", words: ["guwahati", "gauhati"] },
  indore: { label: "Indore", words: ["indore"] },
  visakhapatnam: { label: "Visakhapatnam", words: ["visakhapatnam", "vishakhapatnam", "vizag", "waltair"] },
  srinagar: { label: "Srinagar", words: ["srinagar"] },
  leh: { label: "Leh", words: ["leh"] },
};

export function cityLabel(city: City): string {
  return CITY_INFO[city].label;
}

function normalise(text: string): string {
  return ` ${devanagariToLatin(text).toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim()} `;
}

/** The supported city named in the text (longest name wins), or null. */
export function cityIn(text: string | null | undefined): City | null {
  if (!text) return null;
  const t = normalise(text);
  let best: { city: City; len: number } | null = null;
  for (const [city, info] of Object.entries(CITY_INFO) as Array<[City, { words: string[] }]>) {
    for (const w of info.words) {
      if (t.includes(` ${w} `) && (!best || w.length > best.len)) best = { city, len: w.length };
    }
  }
  return best?.city ?? null;
}

/** True when the text is just the city's name ("Varanasi", "to Goa"), not a place in it. */
export function onlyNamesCity(text: string | null | undefined, city: City): boolean {
  if (!text) return false;
  let t = normalise(text);
  for (const w of [...CITY_INFO[city].words].sort((a, b) => b.length - a.length)) t = t.split(` ${w} `).join(" ");
  return t.replace(/\b(the|to|in|at|city|trip|visit|tour|from|of)\b/g, " ").trim() === "";
}
