import { generateStructured } from "@/lib/ai/client";
import { compareLeg } from "@/features/transport";
import { isNight } from "@/features/transport/time";
import { haversineKm } from "@/lib/geo/haversine";
import { getLandmark, getPlaces } from "@/lib/seed/load";
import {
  LlmItineraryDraft,
  type City,
  type Constraints,
  type Itinerary,
  type ItineraryItem,
  type Leg,
  type PlanResponse,
} from "@/lib/schemas";
import { CITY_INFO, cityIn, cityLabel, onlyNamesCity } from "@/lib/seed/cities";
import { otherCityIn } from "./coverage";
import { isCabOnly, mainMode, optionCost } from "./options";
import { slotForTime } from "./fallback";
import { resolvePlaceText, tripCity } from "./parse";
import { rebudget } from "./rebudget";
import { activityCapPerPerson, assembleDays, chooseStayLandmark, directRouteItems, mustVisitPlace, previousEvening, SLOT_TIMES, slotFor, templateItems, TRANSIT_KINDS, type ActivityDraft, type PlannerSeed } from "./template";
import { addMinutes, computeTotals, isWithinBudget } from "./totals";

export function seedFor(city: City): PlannerSeed {
  return { places: getPlaces(city), landmark: (id) => getLandmark(city, id) };
}

// ---------------------------------------------------------------- LLM draft

const PLAN_SYSTEM = `You draft a day-by-day sightseeing itinerary for a budget traveller in an Indian city.
Rules:
- Pick places ONLY from the candidate list. Copy placeLandmarkId exactly from the list; never invent IDs.
- Do NOT add stay/hostel items or transit items — the app adds check-in, return and travel legs itself.
- 3 or 4 items per day using timeSlot morning_peak, midday, evening_peak, night (in that order). Prefer food items at midday and night.
- Match the traveller's interests; when the budget is small prefer free or cheap places. Don't repeat a place.
- Keep a day's places geographically close (same area names). Prefer candidates with a small kmFromStay; the list is sorted nearest first.
- If a MUST-VISIT place is given, include it on day 1.
- estCostInr: copy the candidate's costInr (do not add anything up). note: one short tip without numbers, prices, or safety and verification claims, or null.
- title: the candidate's name.`;

interface Candidate {
  placeLandmarkId: string;
  name: string;
  kind: "visit" | "food";
  interests: string[];
  costInr: number;
  bestSlots: string[];
  area: string;
  kmFromStay: number;
}

function candidatesFor(seed: PlannerSeed, stayId: string): Candidate[] {
  const stay = seed.landmark(stayId);
  return seed.places
    .filter((p) => p.kind !== "stay" && seed.landmark(p.landmarkId))
    .map((p) => ({
      placeLandmarkId: p.landmarkId,
      name: p.name,
      kind: p.kind as "visit" | "food",
      interests: p.interests,
      costInr: p.costInr,
      bestSlots: p.bestSlots,
      area: (seed.landmark(p.landmarkId) as { area?: string } | undefined)?.area ?? "",
      kmFromStay: stay ? Math.round(haversineKm(stay, seed.landmark(p.landmarkId)!) * 10) / 10 : 0,
    }))
    .sort((a, b) => a.kmFromStay - b.kmFromStay || a.placeLandmarkId.localeCompare(b.placeLandmarkId));
}

/** Put the must-visit place on day 1 if the draft left it out, in the slot that suits it. */
export function ensureMustVisit(byDay: ActivityDraft[][], c: Constraints, seed: PlannerSeed): ActivityDraft[][] {
  const must = mustVisitPlace(c, seed);
  if (!must || byDay.length === 0 || byDay.some((d) => d.some((i) => i.placeLandmarkId === must.landmarkId))) return byDay;
  const slot = slotFor(must);
  const order = ["early_morning", "morning_peak", "midday", "evening_peak", "night"];
  const day1 = byDay[0].filter((i) => i.timeSlot !== slot);
  day1.push({
    timeSlot: slot,
    title: must.name,
    placeLandmarkId: must.landmarkId,
    kind: must.kind,
    estCostInr: must.costInr,
    costEstimated: must.costEstimated,
    note: null,
  });
  day1.sort((a, b) => order.indexOf(a.timeSlot) - order.indexOf(b.timeSlot));
  return [day1, ...byDay.slice(1)];
}

/** Places offered to the model per plan (doubled for trips of 3+ days so days don't repeat). */
const NEAREST_CANDIDATES = 14;

const ACTIVITY_SLOTS = new Set(["early_morning", "morning_peak", "midday", "evening_peak", "night"]);
const UNSUPPORTED_NOTE = /[\p{Nd}₹]|\b(safe|safest|safety|verified|guaranteed?|live)\b/iu;

/** Validate + normalise an LLM draft. Returns per-day activities or null if unusable. */
export function finalizeDraft(draft: LlmItineraryDraft, c: Constraints, seed: PlannerSeed): ActivityDraft[][] | null {
  const days = c.days;
  const byDay: Array<Array<{ order: number; item: ActivityDraft }>> = Array.from({ length: days }, () => []);
  const usedPlaces = new Set<string>();
  for (const it of draft.items) {
    if (it.kind === "transit" || it.kind === "stay") continue;
    if (!Number.isInteger(it.day) || it.day < 1 || it.day > days) continue;
    if (it.placeLandmarkId === null) continue; // we only keep places we can cost from seed
    if (!seed.landmark(it.placeLandmarkId)) continue;
    const named = seed.places.find((p) => p.name.toLowerCase() === it.title.trim().toLowerCase());
    if (named && named.landmarkId !== it.placeLandmarkId) continue;
    const atLm = seed.places.filter((p) => p.landmarkId === it.placeLandmarkId && p.kind !== "stay" && !usedPlaces.has(p.id));
    const place = atLm.find((p) => p.name.toLowerCase() === it.title.toLowerCase()) ?? atLm.find((p) => p.kind === it.kind) ?? atLm[0];
    if (!place) continue;
    usedPlaces.add(place.id);
    byDay[it.day - 1].push({
      order: it.order,
      item: {
        timeSlot: ACTIVITY_SLOTS.has(it.timeSlot) ? it.timeSlot : "evening_peak",
        title: place.name,
        placeLandmarkId: place.landmarkId,
        kind: place.kind,
        estCostInr: place.costInr, // seed overwrites any LLM number
        costEstimated: place.costEstimated,
        note: it.note && !UNSUPPORTED_NOTE.test(it.note) ? it.note.slice(0, 200) : null,
      },
    });
  }
  if (byDay.some((d) => d.length === 0)) return null;
  const slotRank = (s: string) => ["early_morning", "morning_peak", "midday", "evening_peak", "night"].indexOf(s);
  return byDay.map((d) =>
    d
      .sort((a, b) => slotRank(a.item.timeSlot) - slotRank(b.item.timeSlot) || a.order - b.order)
      .slice(0, 5)
      .map((x) => x.item),
  );
}

async function llmItems(c: Constraints, seed: PlannerSeed): Promise<{ items: ItineraryItem[]; provider: string } | null> {
  const stay = chooseStayLandmark(c, seed);
  const must = mustVisitPlace(c, seed);
  const cap = activityCapPerPerson(c, seed);
  // Only the nearest places (plus the must-visit), so the model can't send a day across the city.
  const all = candidatesFor(seed, stay);
  const candidates = all.filter((x, i) => i < NEAREST_CANDIDATES * Math.max(1, Math.min(2, c.days - 1)) || x.placeLandmarkId === must?.landmarkId);
  if (candidates.length === 0) return null;
  const ids = new Set(candidates.map((x) => x.placeLandmarkId));
  const prompt = [
    `Traveller: ${c.days} day(s) in ${c.city}, party of ${c.partySize}, staying near ${seed.landmark(stay)?.name ?? stay}.`,
    `Budget: ${c.budgetInr === null ? "not given" : `₹${c.budgetInr} total for everything`}. Preference: ${c.preference}. Night safety: ${c.safety}.`,
    `Interests: ${c.interests.length ? c.interests.join(", ") : "general sightseeing"}.`,
    ...(cap === null ? [] : [`Activity budget: the chosen candidates' costInr must add up to at most ₹${Math.round(cap)} for the whole trip (per person). Prefer free and cheap places.`]),
    ...(must ? [`MUST-VISIT on day 1 (the traveller's destination): ${must.name} (placeLandmarkId ${must.landmarkId}).`] : []),
    `Candidates (JSON): ${JSON.stringify(candidates)}`,
    `Return {"items":[...]} with day 1..${c.days}.`,
  ].join("\n");
  const res = await generateStructured({
    feature: "plan",
    schema: LlmItineraryDraft,
    system: PLAN_SYSTEM,
    prompt,
    check: (d) => {
      const bad = d.items.filter((i) => i.placeLandmarkId !== null && !ids.has(i.placeLandmarkId)).map((i) => i.placeLandmarkId);
      if (bad.length) return `unknown placeLandmarkId(s): ${bad.slice(0, 5).join(", ")} — use only IDs from the candidate list`;
      const daysSeen = new Set(d.items.map((i) => i.day));
      for (let day = 1; day <= c.days; day++) if (!daysSeen.has(day)) return `day ${day} has no items`;
      return null;
    },
  });
  if (!res) return null;
  const draftDays = finalizeDraft(res.data, c, seed);
  if (!draftDays) return null;
  const byDay = ensureMustVisit(draftDays, c, seed);
  // The model doesn't do arithmetic: if its picks overshoot the activity budget, use the budget-aware template.
  const spent = byDay.flat().reduce((sum, item) => sum + (item.estCostInr ?? 0), 0);
  if (cap !== null && spent > cap * 1.1 + 50) return null;
  return { items: assembleDays(c, seed, byDay), provider: res.provider };
}

// ---------------------------------------------------------------- legs + totals

const DAY = 24 * 60;

function minutesOfDay(clock: string): number {
  const [hours, minutes] = clock.split(":").map(Number);
  return hours * 60 + minutes;
}

async function estimateLeg(c: Constraints, from: string, to: string, departAt: string, day: number, id: string) {
  const result = await compareLeg(
    {
      city: c.city,
      fromLandmarkId: from,
      toLandmarkId: to,
      from: null,
      to: null,
      departAt,
      preference: c.preference,
      safety: c.safety,
      partySize: c.partySize,
      rainCheck: false,
    },
    { network: false, withReason: false },
  ).catch(() => null);
  if (!result) return null;
  const usable = result.options.filter((option) => !option.excluded);
  const chosen = usable.find((option) => option.id === result.recommendedId) ?? usable[0];
  if (!chosen) return null;
  const leg: Leg = {
    id,
    day,
    fromLandmarkId: from,
    toLandmarkId: to,
    departAt,
    chosenMode: mainMode(chosen),
    chosenOptionId: chosen.id,
    chosenLabel: chosen.label,
    costInr: optionCost(chosen),
    minutes: Math.round(chosen.minutes),
    co2g: Math.round(chosen.co2g),
  };
  return { leg, cabG: result.options.find(isCabOnly)?.co2g ?? chosen.co2g };
}

/** Schedule in absolute minutes relative to day 1. Convert to clock time only for routing and display. */
export async function buildLegs(c: Constraints, city: City, draft: ItineraryItem[], direct = false) {
  const places = getPlaces(city);
  const items: ItineraryItem[] = [];
  const legs: Leg[] = [];
  const warnings: string[] = [];
  let co2AllCabG = 0;
  let ready = 0;

  schedule: for (let day = 1; day <= c.days; day++) {
    const start = (day - 1) * DAY;
    const dayItems = draft.filter((item) => item.day === day).sort((a, b) => a.order - b.order);
    const first = dayItems[0];
    if (!first) continue;
    const transfer = first.kind === "transit";
    const origin = first.placeLandmarkId && getLandmark(city, first.placeLandmarkId);
    const previous = !direct && transfer && origin && TRANSIT_KINDS.has(origin.kind) && previousEvening(c.departAt);
    ready = Math.max(ready, start);
    let from = first.placeLandmarkId;
    let legCount = 0;
    items.push(first);

    for (const item of dayItems.slice(1)) {
      const checkIn = transfer && item.order === 1;
      const activity = item.kind === "food" || item.kind === "visit";
      const to = item.placeLandmarkId;
      const depart = checkIn
        ? minutesOfDay(c.departAt ?? SLOT_TIMES[first.timeSlot]) - (previous ? DAY : 0)
        : Math.max(ready, start + minutesOfDay(SLOT_TIMES[item.timeSlot]));
      const departAt = addMinutes("00:00", depart);
      if (depart >= start + DAY || (activity && slotForTime(departAt) !== item.timeSlot)) {
        warnings.push(`Day ${day} omitted ${item.title} because the planned time slot had passed.`);
        continue;
      }

      const ride = from && to && from !== to
        ? await estimateLeg(c, from, to, departAt, day, `leg-d${day}-${legCount + 1}`)
        : null;
      if (!from || !to || (from !== to && !ride)) {
        if (item.kind === "stay" || item.kind === "transit") {
          warnings.push(`Day ${day} travel to ${item.title.replace(/^(Arrive at |Check in: |Start from |Back to )/, "")} could not be estimated. The plan stops here and totals are partial.`);
          break schedule;
        }
        warnings.push(`Day ${day} could not estimate travel to ${item.title}. The stop and ride are excluded from totals.`);
        continue;
      }
      const arrival = depart + (ride?.leg.minutes ?? 0);
      const duration = activity ? places.find((p) => p.landmarkId === to && p.name === item.title)?.durationMin : 0;
      if (duration === undefined || (activity && arrival + duration >= start + DAY)) {
        warnings.push(`Day ${day} omitted ${item.title} because it could not be scheduled before midnight.`);
        continue;
      }

      if (ride) {
        legs.push(ride.leg);
        legCount++;
        co2AllCabG += ride.cabG;
      }
      const clock = addMinutes("00:00", arrival);
      const timeSlot = slotForTime(clock);
      if (activity && timeSlot !== item.timeSlot) {
        warnings.push(`Day ${day} travel delays ${item.title} until about ${clock}. Check opening hours.`);
      }
      let note = item.note;
      if (checkIn || arrival >= start + DAY) {
        const when = arrival < 0 ? "the evening before day 1" : `day ${Math.floor(arrival / DAY) + 1}`;
        note = [`Estimated arrival ${clock} on ${when}.`, note].filter(Boolean).join(" ");
      }
      items.push({ ...item, timeSlot, note });
      ready = arrival + duration;
      from = to;
    }
  }
  if (c.safety === "high" && legs.some((leg) => isNight(city, leg.departAt))) {
    warnings.push("Night rules affect which walks and buses appear in your plan.");
  }
  return { items, legs, co2AllCabG, warnings };
}

export class PlannerLocationError extends Error {}

const SUPPORTED = Object.values(CITY_INFO).map((c) => c.label).join(", ");

export async function buildPlan(input: Constraints): Promise<PlanResponse> {
  const warnings: string[] = [];
  // A destination in a city we have no data for ("Hyderabad to Surat"): say so instead of planning elsewhere.
  const destOther = cityIn(input.destinationText) ? null : otherCityIn(input.destinationText);
  if (destOther) {
    const originOther = otherCityIn(input.originText) ?? (cityIn(input.originText) ? cityLabel(cityIn(input.originText)!) : null);
    const route = originOther ? `${originOther} → ${destOther}` : destOther;
    throw new PlannerLocationError(`We can't plan ${route} yet. Trip planning is available in ${SUPPORTED}.`);
  }
  const city = tripCity(input.city, input.originText, input.destinationText);
  const label = cityLabel(city);
  if (getPlaces(city).length === 0) {
    throw new PlannerLocationError(`We don't have route and place data for ${label} yet. Trip planning is available in ${SUPPORTED}.`);
  }
  const keepIds = city === input.city;
  const originCity = cityIn(input.originText);
  // Arriving from another city ("Hyderabad to Varanasi", "Mumbai to Bangalore"): plan the destination city and say the intercity trip isn't included.
  const fromElsewhere = (originCity && originCity !== city ? cityLabel(originCity) : null) ?? (resolvePlaceText(city, input.originText) ? null : otherCityIn(input.originText));
  const originText = fromElsewhere || onlyNamesCity(input.originText, city) ? null : input.originText;
  const destinationText = onlyNamesCity(input.destinationText, city) ? null : input.destinationText;
  if (fromElsewhere) warnings.push(`Travel from ${fromElsewhere} to ${label} isn't included; the plan starts in ${label}.`);
  const originLandmarkId = (keepIds && input.originLandmarkId && getLandmark(city, input.originLandmarkId)?.id) || resolvePlaceText(city, originText);
  const destinationLandmarkId = (keepIds && input.destinationLandmarkId && getLandmark(city, input.destinationLandmarkId)?.id) || resolvePlaceText(city, destinationText);
  if (originText?.trim() && !originLandmarkId) throw new PlannerLocationError(`We couldn't find “${input.originText}” as a starting point in ${label}. Try a nearby landmark.`);
  if (destinationText?.trim() && !destinationLandmarkId) throw new PlannerLocationError(`We couldn't find “${input.destinationText}” as a destination in ${label}. Try a nearby landmark.`);
  if (input.originLandmarkId && !originLandmarkId) {
    warnings.push("Couldn't find that start point; planned from your stay");
  }
  const c: Constraints = {
    ...input,
    originText,
    destinationText,
    city,
    days: Math.min(7, Math.max(1, Math.round(input.days))),
    partySize: Math.min(6, Math.max(1, Math.round(input.partySize))),
    budgetInr: input.budgetInr === 0 ? null : input.budgetInr,
    originLandmarkId,
    destinationLandmarkId,
  };
  const seed = seedFor(city);
  const from = originLandmarkId ? seed.landmark(originLandmarkId) : undefined;
  const to = destinationLandmarkId ? seed.landmark(destinationLandmarkId) : undefined;
  const direct = c.days === 1 && !c.interests.length && Boolean(c.originText && c.destinationText)
    && !/\b(hostel|hotel|stay|lodge|guesthouse|guest house)\b/i.test(c.destinationText ?? "");
  const route = direct && from && to ? directRouteItems(from, to, c.departAt ? slotForTime(c.departAt) : c.timeSlot ?? "morning_peak") : null;
  const llm = route ? null : await llmItems(c, seed);
  const draft = route ?? llm?.items ?? templateItems(c, seed);

  const { items, legs, co2AllCabG, warnings: legWarnings } = await buildLegs(c, city, draft, route !== null);
  warnings.push(...legWarnings);
  const totals = computeTotals(items, legs, c.partySize, co2AllCabG);
  const withinBudget = isWithinBudget(totals.totalInr, c.budgetInr);
  if (items.some((i) => i.costEstimated) || legs.length > 0) warnings.push("Prices are estimates (~₹ est.) from published tariffs and typical costs.");

  const itinerary: Itinerary = { city, days: c.days, budgetInr: c.budgetInr, items, legs, totals, withinBudget, warnings };
  // A direct A-to-B route needs no model, so it must not be reported as "AI offline".
  const source = route || llm ? "live" : "fallback";
  if (c.budgetInr === null || withinBudget) return { itinerary, source };

  const adjusted = rebudget({ itinerary: { ...itinerary, budgetInr: null }, newBudgetInr: c.budgetInr, preference: c.preference }, c.partySize);
  const changed = adjusted.diff.length;
  if (changed > 0) {
    const rides = `${changed} ${changed === 1 ? "ride" : "rides"}`;
    adjusted.itinerary.warnings.push(adjusted.feasible
      ? `Adjusted ${rides} to fit your ₹${c.budgetInr.toLocaleString("en-IN")} budget.`
      : `Adjusted ${rides}, saving ~₹${adjusted.savedInr.toLocaleString("en-IN")}.`);
  }
  return { itinerary: adjusted.itinerary, source };
}
