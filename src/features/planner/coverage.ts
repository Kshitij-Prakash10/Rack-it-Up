import { City } from "@/lib/schemas";
import { cityIn } from "@/lib/seed/cities";
import { getPlaces, normalizeText, resolveLandmark } from "@/lib/seed/load";

/**
 * Service coverage. A trip that names a city we have no seed data for must be
 * refused honestly instead of silently planned somewhere else. Pure: reads only bundled seed data.
 */

// Major Indian cities and states (supported ones are skipped by otherCityIn) (lowercase, common spellings).
export const UNSUPPORTED_PLACES: readonly string[] = [
  "mumbai", "bombay", "delhi", "new delhi", "noida", "gurgaon", "gurugram", "faridabad", "ghaziabad",
  "hyderabad", "secunderabad", "chennai", "madras", "kolkata", "calcutta", "pune", "ahmedabad", "surat",
  "vadodara", "jaipur", "udaipur", "jodhpur", "lucknow", "kanpur", "varanasi", "banaras", "benaras", "agra",
  "prayagraj", "allahabad", "patna", "ranchi", "bhopal", "indore", "nagpur", "nashik", "aurangabad",
  "goa", "panaji", "kochi", "cochin", "trivandrum", "thiruvananthapuram", "kozhikode", "calicut",
  "coimbatore", "madurai", "ooty", "pondicherry", "puducherry", "mysore", "mysuru", "mangalore",
  "mangaluru", "hubli", "hubballi", "belgaum", "belagavi", "coorg", "kodagu", "chikmagalur", "hampi",
  "tirupati", "vijayawada", "visakhapatnam", "vizag", "warangal", "bhubaneswar", "guwahati",
  "shillong", "darjeeling", "gangtok", "chandigarh", "amritsar", "ludhiana", "shimla", "manali",
  "dehradun", "rishikesh", "haridwar", "srinagar", "leh", "jammu", "raipur", "kota", "ajmer",
  "pushkar", "jaisalmer", "dharamshala", "nainital", "mathura", "vrindavan", "kashmir", "kerala",
  "tamil nadu", "andhra pradesh", "telangana", "maharashtra", "gujarat", "rajasthan", "punjab",
  "uttar pradesh", "bihar", "odisha", "west bengal", "assam", "himachal", "uttarakhand",
];

function normalise(text: string): string {
  return ` ${text.toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim()} `;
}

/** The first unsupported city/state named in the text, title-cased, or null (also null when a supported city is named). */
export function otherCityIn(text: string | null | undefined): string | null {
  if (!text || cityIn(text)) return null;
  const t = normalise(text);
  const hit = [...UNSUPPORTED_PLACES].sort((a, b) => b.length - a.length).find((p) => t.includes(` ${p} `));
  if (!hit || isLocalLandmark(text, hit)) return null;
  return hit.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/** "Gujarat Science City", "Kerala Folklore Museum": a seeded landmark whose own name carries the place word. */
function isLocalLandmark(text: string, word: string): boolean {
  return City.options.some((city) => {
    if (getPlaces(city).length === 0) return false;
    const hit = resolveLandmark(city, text);
    return Boolean(hit && [hit.name, ...hit.aliases].some((name) => ` ${normalizeText(name)} `.includes(` ${word} `)));
  });
}
