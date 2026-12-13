import { generateStructured } from "@/lib/ai/client";
import { compareLeg } from "@/features/transport";
import { isNight } from "@/features/transport/time";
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
import { isCabOnly, mainMode, optionCost } from "./options";
import { slotForTime } from "./fallback";
import { resolvePlaceText } from "./parse";
import { rebudget } from "./rebudget";
import { assembleDays, chooseStayLandmark, directRouteItems, previousEvening, SLOT_TIMES, templateItems, TRANSIT_KINDS, type ActivityDraft, type PlannerSeed } from "./template";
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
- Keep a day's places geographically close (same area names).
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
}

function candidatesFor(seed: PlannerSeed): Candidate[] {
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
    }));
}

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
  const candidates = candidatesFor(seed);
  if (candidates.length === 0) return null;
  const ids = new Set(candidates.map((x) => x.placeLandmarkId));
  const stay = chooseStayLandmark(c, seed);
  const prompt = [
    `Traveller: ${c.days} day(s) in ${c.city}, party of ${c.partySize}, staying near ${seed.landmark(stay)?.name ?? stay}.`,
    `Budget: ${c.budgetInr === null ? "not given" : `₹${c.budgetInr} total for everything`}. Preference: ${c.preference}. Night safety: ${c.safety}.`,
    `Interests: ${c.interests.length ? c.interests.join(", ") : "general sightseeing"}.`,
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
  const byDay = finalizeDraft(res.data, c, seed);
  if (!byDay) return null;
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
          warnings.push(`Day ${day} travel to ${item.title.replace(/^(Arrive at |Check in: |Back to )/, "")} could not be estimated. The plan stops here and totals are partial.`);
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

export async function buildPlan(input: Constraints): Promise<PlanResponse> {
  const warnings: string[] = [];
  const city = input.city;
  if (getPlaces(city).length === 0) {
    throw new PlannerLocationError(`Trip planning is available in Bengaluru. We don't have route and place data for ${city === "delhi" ? "Delhi" : city}.`);
  }
  const originLandmarkId = (input.originLandmarkId && getLandmark(city, input.originLandmarkId)?.id) || resolvePlaceText(city, input.originText);
  const destinationLandmarkId = (input.destinationLandmarkId && getLandmark(city, input.destinationLandmarkId)?.id) || resolvePlaceText(city, input.destinationText);
  if (input.originText?.trim() && !originLandmarkId) throw new PlannerLocationError(`We couldn't find “${input.originText}” as a starting point in Bengaluru. Try a nearby landmark.`);
  if (input.destinationText?.trim() && !destinationLandmarkId) throw new PlannerLocationError(`We couldn't find “${input.destinationText}” as a destination in Bengaluru. Try a nearby landmark.`);
  if (input.originLandmarkId && !originLandmarkId) {
    warnings.push("Couldn't find that start point; planned from your stay");
  }
  const c: Constraints = {
    ...input,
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
  const source = llm ? "live" : "fallback";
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
