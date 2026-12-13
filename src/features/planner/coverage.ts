/**
 * Service coverage. Only Bengaluru has seed data, so a trip that names another
 * city must be refused honestly instead of silently planned as Bengaluru.
 * Pure: no I/O.
 */

// Major Indian cities and states other than Bengaluru (lowercase, common spellings).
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

/** True when the text names Bengaluru itself (not a place in it). */
export function namesBengaluru(text: string | null | undefined): boolean {
  return Boolean(text) && / (bengaluru|bangalore|blr) /.test(normalise(text as string));
}

/** The first non-Bengaluru city/state named in the text, title-cased, or null. */
export function otherCityIn(text: string | null | undefined): string | null {
  if (!text) return null;
  const t = normalise(text);
  if (/ (bengaluru|bangalore|blr) /.test(t)) return null;
  const hit = [...OTHER_PLACES].sort((a, b) => b.length - a.length).find((p) => t.includes(` ${p} `));
  return hit ? hit.replace(/\b\w/g, (ch) => ch.toUpperCase()) : null;
}
