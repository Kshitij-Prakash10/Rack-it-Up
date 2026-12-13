import { generateStructured } from "@/lib/ai/client";
import { resolveLandmark } from "@/lib/seed/load";
import { Constraints, type City, type ParseRequest, type ParseResponse } from "@/lib/schemas";
import { fallbackParse } from "./fallback";

const SYSTEM = `You convert a traveller's message (English, Hindi or Hinglish) about a trip in an Indian city into JSON constraints.
Rules:
- Only extract what the user said. Never compute prices, distances or durations.
- originText / destinationText: copy the user's own words for the start and end place (e.g. "airport", "indiranagar hostel"); null if not mentioned. Leave originLandmarkId and destinationLandmarkId null — landmark IDs are resolved in code.
- city: "bengaluru" (Bangalore/BLR) or "delhi"; default "bengaluru".
- days: trip length 1..7. "kal"/"aaj" say WHEN, not how long; "weekend" = 2; if no length is given use 2 for a sightseeing trip and 1 for a single A-to-B ride.
- budgetInr: total budget as an integer in rupees ("3k" = 3000); null if none.
- partySize: number of travellers including the user (1..6); default 1.
- departAt: 24h "HH:MM" if a clock time is given ("10 pm" = "22:00"), else null. timeSlot: early_morning (05-07), morning_peak (07-11), midday (11-16), evening_peak (16-20), night (20-23), late_night (23-05); "raat" = night; null if no time is implied.
- preference: cheapest ("sasta", "cheap"), fastest ("jaldi", "quick"), greenest ("eco"), safest, else balanced.
- safety: "high" if the user mentions safety ("safe", "surakshit") or travelling at night alone, else "standard".
- language: "hinglish" for Hindi written in Latin script, "hi" for Devanagari, else "en".
- interests: up to 6 short lowercase tags from: food, history, shopping, nature, nightlife, spiritual, cafes, culture.
- womenOnlyCompanions: true only if the user asks for women/girls-only companions.

Examples:
Message: "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye"
JSON: {"city":"bengaluru","originText":"airport","destinationText":"indiranagar hostel","originLandmarkId":null,"destinationLandmarkId":null,"days":2,"budgetInr":3000,"partySize":1,"departAt":"22:00","timeSlot":"night","preference":"balanced","safety":"high","language":"hinglish","interests":[],"womenOnlyCompanions":false}
Message: "Airport to Indiranagar hostel at 10 pm, cheapest safe option"
JSON: {"city":"bengaluru","originText":"airport","destinationText":"indiranagar hostel","originLandmarkId":null,"destinationLandmarkId":null,"days":1,"budgetInr":null,"partySize":1,"departAt":"22:00","timeSlot":"night","preference":"cheapest","safety":"high","language":"en","interests":[],"womenOnlyCompanions":false}
Message: "hum 3 ladkiyan weekend pe jayenge, ₹5k, khana aur shopping, majestic se shuru"
JSON: {"city":"bengaluru","originText":"majestic","destinationText":null,"originLandmarkId":null,"destinationLandmarkId":null,"days":2,"budgetInr":5000,"partySize":3,"departAt":null,"timeSlot":null,"preference":"balanced","safety":"standard","language":"hinglish","interests":["food","shopping"],"womenOnlyCompanions":false}`;

const GENERIC_WORDS = new Set(["the", "a", "my", "near", "area", "hostel", "hotel", "pg", "side", "wala", "wali", "stop"]);

/** Code-only landmark resolution: whole phrase first, then shorter word windows. */
export function resolvePlaceText(city: City, text: string | null): string | null {
  if (!text) return null;
  const clean = text.toLowerCase().trim();
  if (!clean) return null;
  const direct = resolveLandmark(city, clean);
  if (direct) return direct.id;
  const words = clean.split(/\s+/).filter(Boolean);
  for (let len = Math.min(words.length - 1, 4); len >= 1; len--) {
    for (let i = 0; i + len <= words.length; i++) {
      const window = words.slice(i, i + len);
      if (window.every((w) => GENERIC_WORDS.has(w))) continue;
      const hit = resolveLandmark(city, window.join(" "));
      if (hit) return hit.id;
    }
  }
  return null;
}

function withLandmarks(c: Constraints): Constraints {
  return {
    ...c,
    originLandmarkId: resolvePlaceText(c.city, c.originText),
    destinationLandmarkId: resolvePlaceText(c.city, c.destinationText),
  };
}

export async function parseRequest(req: ParseRequest): Promise<ParseResponse> {
  const llm = await generateStructured({
    feature: "parse",
    schema: Constraints,
    system: SYSTEM,
    prompt: `${req.city ? `City selected in the app: ${req.city}\n` : ""}Message: ${JSON.stringify(req.text)}\nJSON:`,
  });

  if (llm) {
    const c = llm.data;
    const constraints = withLandmarks({
      ...c,
      interests: c.interests.map((s) => s.toLowerCase().trim()).filter(Boolean).slice(0, 6),
    });
    return { constraints, source: "live", provider: llm.provider };
  }

  return { constraints: withLandmarks(fallbackParse(req.text, req.city)), source: "fallback", provider: null };
}
