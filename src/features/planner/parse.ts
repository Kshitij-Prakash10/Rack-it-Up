import { generateStructured } from "@/lib/ai/client";
import { cityIn, onlyNamesCity } from "@/lib/seed/cities";
import { getPlaces, matchLandmark, resolveLandmark } from "@/lib/seed/load";
import { City as CityEnum, Constraints, type City, type ParseRequest, type ParseResponse } from "@/lib/schemas";
import { isNight } from "@/features/transport/time";
import { otherCityIn } from "./coverage";
import { fallbackParse } from "./fallback";
import { asksForSightseeing, extractTripIntent } from "./tripIntent";

const SYSTEM = `You convert a traveller's message (English, Hindi or Hinglish) about a trip in an Indian city into JSON constraints.
Rules:
- Only extract what the user said. Never compute prices, distances or durations.
- originText / destinationText: copy the user's own words for the start and end place (e.g. "airport", "indiranagar hostel"); null if not mentioned. Place names written in another script (Devanagari, Kannada, Tamil, ...) go in English letters ("कोरमंगला" = "Koramangala"), because code matches them by their English names. Leave originLandmarkId and destinationLandmarkId null — landmark IDs are resolved in code.
- city: the city the trip happens in — the DESTINATION's city when the user travels between cities ("Hyderabad to Varanasi" = "varanasi"). One of bengaluru (Bangalore/BLR), delhi, mumbai, hyderabad, chennai, kolkata, jaipur, agra, varanasi, goa, mysuru (Mysore), pune, kochi (Cochin), udaipur, amritsar, rishikesh, puducherry (Pondicherry), ahmedabad, lucknow, chandigarh, ooty, shimla, manali, darjeeling, jodhpur, jaisalmer, hampi (Hosapete), madurai, thiruvananthapuram (Trivandrum), bhubaneswar (incl. Puri and Konark), guwahati, indore, visakhapatnam (Vizag), srinagar, leh; default "bengaluru".
- days: trip length 1..7. "kal"/"aaj" say WHEN, not how long; "weekend" = 2; if no length is given use 2 for a sightseeing trip and 1 for a single A-to-B ride.
- budgetInr: total budget as an integer in rupees ("3k" = 3000); null if none.
- partySize: number of travellers including the user (1..6); default 1.
- departAt: 24h "HH:MM" if a clock time is given ("10 pm" = "22:00"), else null. timeSlot: early_morning (05-07), morning_peak (07-11), midday (11-16), evening_peak (16-20), night (20-23), late_night (23-05); "raat" = night; null if no time is implied.
- preference: cheapest ("sasta", "cheap"), fastest ("jaldi", "quick"), greenest ("eco"), safest, else balanced.
- safety: "high" if the user mentions safety ("safe", "surakshit") or travelling at night alone, else "standard".
- language: "hinglish" for Hindi written in Latin script, "hi" for Devanagari, else "en".
- interests: up to 6 short lowercase tags from: food, history, shopping, nature, nightlife, spiritual, cafes, culture. Do not infer interests from the name of a start or end place.
- womenOnlyCompanions: true only if the user asks for women/girls-only companions.

Examples:
Message: "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye"
JSON: {"city":"bengaluru","originText":"airport","destinationText":"indiranagar hostel","originLandmarkId":null,"destinationLandmarkId":null,"days":2,"budgetInr":3000,"partySize":1,"departAt":"22:00","timeSlot":"night","preference":"balanced","safety":"high","language":"hinglish","interests":[],"womenOnlyCompanions":false}
Message: "Airport to Indiranagar hostel at 10 pm, cheapest safe option"
JSON: {"city":"bengaluru","originText":"airport","destinationText":"indiranagar hostel","originLandmarkId":null,"destinationLandmarkId":null,"days":1,"budgetInr":null,"partySize":1,"departAt":"22:00","timeSlot":"night","preference":"cheapest","safety":"high","language":"en","interests":[],"womenOnlyCompanions":false}
Message: "hum 3 ladkiyan weekend pe jayenge, ₹5k, khana aur shopping, majestic se shuru"
JSON: {"city":"bengaluru","originText":"majestic","destinationText":null,"originLandmarkId":null,"destinationLandmarkId":null,"days":2,"budgetInr":5000,"partySize":3,"departAt":null,"timeSlot":null,"preference":"balanced","safety":"standard","language":"hinglish","interests":["food","shopping"],"womenOnlyCompanions":false}`;

/** Resolve the complete place text, preserving qualifiers on generic landmarks. */
export function resolvePlaceText(city: City, text: string | null): string | null {
  return text ? resolveLandmark(city, text)?.id ?? null : null;
}

/**
 * Text that resolves to a landmark in `city` itself, else in exactly one other seeded city,
 * or in one city more strongly than in any other: "Dhauli Shanti Stupa" is Bhubaneswar's own
 * name, while Leh only has "Shanti Stupa" inside it, and "Rock Beach" only looks like "RK Beach".
 */
function cityOfPlace(city: City, text: string | null): City | null {
  if (!text?.trim()) return null;
  if (resolveLandmark(city, text)) return city;
  const hits = CityEnum.options.flatMap((other) => {
    const match = other !== city && getPlaces(other).length > 0 ? matchLandmark(other, text) : null;
    return match ? [{ city: other, strength: match.strength }] : [];
  });
  const best = Math.max(0, ...hits.map((h) => h.strength));
  const top = hits.filter((h) => h.strength === best);
  return top.length === 1 ? top[0].city : null;
}

/**
 * The city a trip happens in, decided in code: a city named in the destination
 * ("Hyderabad to Varanasi" → varanasi), else the city whose landmark the
 * destination names ("Charminar"), else the same for the start, else `city`.
 */
export function tripCity(city: City, originText: string | null, destinationText: string | null): City {
  return namedCity(city, originText, destinationText) ?? cityOfPlace(city, destinationText) ?? cityOfPlace(city, originText) ?? cityIn(originText) ?? city;
}

/**
 * The city the destination names, unless it is a local landmark of the start's city
 * that only shares a city's name ("Fort Kochi to Kashi Art Cafe" stays in Kochi).
 */
function namedCity(city: City, originText: string | null, destinationText: string | null): City | null {
  const named = cityIn(destinationText);
  if (!named || !destinationText || !originText?.trim() || onlyNamesCity(destinationText, named) || resolveLandmark(named, destinationText)) return named;
  const local = cityIn(originText) ?? cityOfPlace(city, originText);
  return local && local !== named && resolveLandmark(local, destinationText) ? local : named;
}

/** The supported or unsupported city a place text names, lowercase, or null. */
function cityNamed(text: string | null): string | null {
  return cityIn(text) ?? otherCityIn(text)?.toLowerCase() ?? null;
}

/**
 * Explicit intent in the traveller's own words beats a model's (or the rules')
 * guess: "Hyderabad to Varanasi" plans Varanasi and keeps "Hyderabad" as the
 * origin for the intercity note; "sightseeing in Surat" keeps "Surat" so the
 * planner refuses it. A start or end that is a place in the named city stays.
 * "sightseeing" is kept as an interest only when the traveller said it.
 */
export function applyTripIntent(text: string, input: Constraints): Constraints {
  const intent = extractTripIntent(text);
  let { originText, destinationText } = input;
  const dest = intent.destinationText;
  const destKey = cityNamed(dest);
  const destCity = cityIn(dest);
  if (dest && destKey) {
    const keep = destCity
      ? tripCity(input.city, originText, destinationText) === destCity && !(cityNamed(destinationText) && cityNamed(destinationText) !== destKey)
      : cityNamed(destinationText) === destKey;
    if (!keep) destinationText = dest;
  }
  const origin = intent.originText;
  const originKey = cityNamed(origin);
  const originCity = cityIn(origin);
  if (origin && originKey && originKey !== destKey) {
    const named = cityNamed(originText);
    const keep = originText?.trim()
      && (named === originKey
        || (named === null && ((originCity && resolveLandmark(originCity, originText)) || (destCity && resolveLandmark(destCity, originText)))));
    if (!keep) originText = origin;
  }
  const explicit = asksForSightseeing(text);
  let interests = input.interests.filter((tag) => explicit || tag !== "sightseeing");
  if (explicit && interests.length === 0) interests = ["sightseeing"];
  const moved = originText !== input.originText || destinationText !== input.destinationText;
  return {
    ...input,
    originText,
    destinationText,
    originLandmarkId: moved ? null : input.originLandmarkId,
    destinationLandmarkId: moved ? null : input.destinationLandmarkId,
    city: destCity && destinationText === dest ? destCity : input.city,
    interests,
  };
}

function withLandmarks(input: Constraints): Constraints {
  const c = { ...input, city: tripCity(input.city, input.originText, input.destinationText) };
  return {
    ...c,
    originLandmarkId: resolvePlaceText(c.city, c.originText),
    destinationLandmarkId: resolvePlaceText(c.city, c.destinationText),
  };
}

/**
 * No city named and no start or end given ("Elephanta caves 1 day trip"): take the
 * city whose landmark the message names, if exactly one city has it.
 */
function cityFromMessage(req: ParseRequest, c: Constraints): Constraints {
  if (req.city || cityIn(req.text) || c.originText || c.destinationText) return c;
  const guess = cityOfPlace(c.city, req.text);
  return guess && guess !== c.city ? withLandmarks({ ...c, city: guess }) : c;
}

/**
 * A trip that starts after dark gets the night rules, so the plan matches what
 * the screen says about 21:00. The traveller can still switch them off.
 */
function withNightRules<T extends Constraints>(c: T): T {
  return c.departAt && isNight(c.city, c.departAt) ? { ...c, safety: "high" } : c;
}

/** The no-AI path: rule-based parse with the same trip, landmark, city and night rules as the live path. */
export function offlineParse(req: ParseRequest): Constraints {
  return withNightRules(cityFromMessage(req, withLandmarks(applyTripIntent(req.text, fallbackParse(req.text, req.city)))));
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
    const constraints = cityFromMessage(req, withLandmarks(applyTripIntent(req.text, {
      ...c,
      interests: c.interests.map((s) => s.toLowerCase().trim()).filter(Boolean).slice(0, 6),
    })));
    return { constraints: withNightRules(constraints), source: "live", provider: llm.provider };
  }

  return { constraints: offlineParse(req), source: "fallback", provider: null };
}
