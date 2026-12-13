import { cityIn } from "@/lib/seed/cities";

/**
 * Service coverage. A trip that names a city we have no seed data for must be
 * refused honestly instead of silently planned somewhere else. Pure: no I/O.
 */

// Major Indian cities and states (supported ones are skipped by otherCityIn) (lowercase, common spellings).
const OTHER_PLACES = [
  "mumbai", "bombay", "delhi", "new delhi", "noida", "gurgaon", "gurugram", "faridabad", "ghaziabad",
  "hyderabad", "secunderabad", "chennai", "madras", "kolkata", "calcutta", "pune", "ahmedabad", "surat",
  "vadodara", "jaipur", "udaipur", "jodhpur", "lucknow", "kanpur", "varanasi", "banaras", "benaras", "agra",
  "prayagraj", "allahabad", "patna", "ranchi", "bhopal", "indore", "nagpur", "nashik", "aurangabad",
  "goa", "panaji", "kochi", "cochin", "trivandrum", "thiruvananthapuram", "kozhikode", "calicut",
  "coimbatore", "madurai", "ooty", "pondicherry", "puducherry", "mysore", "mysuru", "mangalore",
  "mangaluru", "hubli", "hubballi", "belgaum", "belagavi", "coorg", "kodagu", "chikmagalur", "hampi",
  "tirupati", "vijayawada", "visakhapatnam", "vizag", "warangal", "bhubaneswar", "puri", "guwahati",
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
  const hit = [...OTHER_PLACES].sort((a, b) => b.length - a.length).find((p) => t.includes(` ${p} `));
  return hit ? hit.replace(/\b\w/g, (ch) => ch.toUpperCase()) : null;
}
