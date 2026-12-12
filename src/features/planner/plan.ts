import { generateStructured } from "@/lib/ai/client";
import { compareLeg } from "@/features/transport";
import { getLandmark, getPlaces } from "@/lib/seed/load";
import {
  LlmItineraryDraft,
  type City,
  type Constraints,
  type ItineraryItem,
  type Leg,
  type PlanResponse,
} from "@/lib/schemas";
import { isCabOnly, mainMode, optionCost } from "./options";
import { assembleDays, chooseStayLandmark, SLOT_TIMES, templateItems, type ActivityDraft, type PlannerSeed } from "./template";
import { addMinutes, computeTotals, isNight, isWithinBudget } from "./totals";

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
- estCostInr: copy the candidate's costInr (do not add anything up). note: one short tip or null.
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

/** Validate + normalise an LLM draft. Returns per-day activities or null if unusable. */
export function finalizeDraft(draft: LlmItineraryDraft, c: Constraints, seed: PlannerSeed): ActivityDraft[][] | null {
  const days = c.days;
  const byDay: Array<Array<{ order: number; item: ActivityDraft }>> = Array.from({ length: days }, () => []);
  const usedPlaces = new Set<string>();
  for (const it of draft.items) {
    if (it.kind === "transit" || it.kind === "stay") continue;
    if (!Number.isInteger(it.day) || it.day < 1 || it.day > days) continue;
    if (it.placeLandmarkId === null) continue; // we only keep places we can cost from seed
    const lm = seed.landmark(it.placeLandmarkId);
    if (!lm) continue;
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
        note: it.note ? it.note.slice(0, 200) : null,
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

/** Departure time of the leg arriving at `to`: its slot time, kept after the previous leg. */
function legDepartAt(to: ItineraryItem, prevDepart: string | null): string {
  const base = SLOT_TIMES[to.timeSlot];
  if (prevDepart === null) return base;
  const toMin = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  return toMin(base) > toMin(prevDepart) ? base : addMinutes(prevDepart, 60);
}

export async function buildLegs(
  c: Constraints,
  city: City,
  items: ItineraryItem[],
): Promise<{ legs: Leg[]; co2AllCabG: number; warnings: string[] }> {
  const pairs: Array<{ id: string; day: number; from: string; to: string; departAt: string }> = [];
  for (let day = 1; day <= c.days; day++) {
    const dayItems = items.filter((i) => i.day === day && i.placeLandmarkId).sort((a, b) => a.order - b.order);
    let prevDepart: string | null = null;
    let n = 0;
    for (let k = 1; k < dayItems.length; k++) {
      const from = dayItems[k - 1].placeLandmarkId!;
      const to = dayItems[k].placeLandmarkId!;
      if (from === to) continue;
      const arrival = day === 1 && k === 1 && dayItems[0].kind === "transit";
      // the arrival leg runs at the user's stated time (e.g. 22:00 the night before) and doesn't shift the day
      const departAt: string = arrival ? (c.departAt ?? SLOT_TIMES[dayItems[0].timeSlot]) : legDepartAt(dayItems[k], prevDepart);
      if (!arrival) prevDepart = departAt;
      pairs.push({ id: `leg-d${day}-${++n}`, day, from, to, departAt });
    }
  }

  const warnings: string[] = [];
  const results = await Promise.all(
    pairs.map(async (p) => {
      try {
        const res = await compareLeg(
          {
            city,
            fromLandmarkId: p.from,
            toLandmarkId: p.to,
            from: null,
            to: null,
            departAt: p.departAt,
            preference: c.preference,
            safety: c.safety,
            partySize: c.partySize,
            rainCheck: false,
          },
          { network: false, withReason: false },
        );
        return { p, res };
      } catch {
        return { p, res: null };
      }
    }),
  );

  const legs: Leg[] = [];
  let co2AllCabG = 0;
  let skipped = 0;
  for (const { p, res } of results) {
    const usable = res?.options.filter((o) => !o.excluded) ?? [];
    const chosen = usable.find((o) => o.id === res?.recommendedId) ?? [...usable].sort((a, b) => a.score - b.score)[0];
    if (!res || !chosen) {
      skipped++;
      continue;
    }
    const cab = res.options.find(isCabOnly);
    co2AllCabG += cab ? cab.co2g : chosen.co2g;
    legs.push({
      id: p.id,
      day: p.day,
      fromLandmarkId: p.from,
      toLandmarkId: p.to,
      departAt: p.departAt,
      chosenMode: mainMode(chosen),
      chosenOptionId: chosen.id,
      chosenLabel: chosen.label,
      costInr: optionCost(chosen),
      minutes: Math.round(chosen.minutes),
      co2g: Math.round(chosen.co2g),
    });
  }
  if (skipped) warnings.push(`${skipped} leg(s) could not be estimated and are not included in the totals.`);
  if (c.safety === "high" && legs.some((l) => isNight(l.departAt))) {
    warnings.push("Night legs (after 21:00) avoid long walks and buses — night safety is on.");
  }
  return { legs, co2AllCabG, warnings };
}

export async function buildPlan(input: Constraints): Promise<PlanResponse> {
  const warnings: string[] = [];
  let city: City = input.city;
  if (getPlaces(city).length === 0) {
    warnings.push(`We don't have ${city} data yet — showing a Bengaluru plan.`);
    city = "bengaluru";
  }
  const c: Constraints = {
    ...input,
    city,
    days: Math.min(7, Math.max(1, Math.round(input.days))),
    partySize: Math.min(6, Math.max(1, Math.round(input.partySize))),
    originLandmarkId: input.originLandmarkId && getLandmark(city, input.originLandmarkId) ? input.originLandmarkId : null,
    destinationLandmarkId: input.destinationLandmarkId && getLandmark(city, input.destinationLandmarkId) ? input.destinationLandmarkId : null,
  };
  const seed = seedFor(city);

  const llm = await llmItems(c, seed);
  const items = llm?.items ?? templateItems(c, seed);

  const { legs, co2AllCabG, warnings: legWarnings } = await buildLegs(c, city, items);
  warnings.push(...legWarnings);
  const totals = computeTotals(items, legs, c.partySize, co2AllCabG);
  const withinBudget = isWithinBudget(totals.totalInr, c.budgetInr);
  if (!withinBudget && c.budgetInr !== null) {
    warnings.push(`Estimated total ~₹${totals.totalInr} is over your ₹${c.budgetInr} budget — lower the budget slider to swap to cheaper legs.`);
  }
  if (items.some((i) => i.costEstimated) || legs.length > 0) warnings.push("Prices are estimates (~₹ est.) from published tariffs and typical costs.");

  return {
    itinerary: { city, days: c.days, budgetInr: c.budgetInr, items, legs, totals, withinBudget, warnings },
    source: llm ? "live" : "fallback",
  };
}
