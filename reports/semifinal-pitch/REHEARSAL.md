# SmartJourney AI semifinal rehearsal

## Rehearsal prompts

- Bengaluru: `Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye`
- Pune: `Plan 2 days of sightseeing in Pune, budget ₹5,000 for one person, with culture and local food.`

Preload both trips on the same preview revision. Use the values and source labels shown in that rehearsal.

## 90-second demo

| Time | Action | Narration |
| --- | --- | --- |
| 0:00–0:15 | Enter the Bengaluru prompt and show the parsed fields. | “This traveller lands at Bengaluru airport at 10 pm and has ₹3,000 for two days. One Hinglish sentence gives us the city, departure time and budget.” |
| 0:15–0:38 | Show the plan and ask the judge to choose ₹3,000 or ₹4,500. | “Which budget would you choose? Let's see what changes.” |
| 0:38–0:58 | Apply the budget and read the actual plan total and one ride change. | “This ride changes from [before] to [after], with [fare difference] and [time difference].” If no ride changes, explain the result shown. |
| 0:58–1:14 | Reset and open Compare from the airport leg. | “Move compares fares and times for the same route and 22:00 departure.” |
| 1:14–1:30 | Switch to the Pune plan. | “The same flow works in Pune. The model interprets the request. Code validates the places and calculates the estimates.” |

## Three-minute walkthrough

| Time | Action |
| --- | --- |
| 0:00–0:24 | Submit Bengaluru and trace the parsed city, time, days and budget. |
| 0:24–0:52 | Show the stop order, priced rides, night rules and estimated group total. |
| 0:52–1:28 | Invite a lower or higher budget. Read a changed fare, time and total. Reset to the original plan. |
| 1:28–1:55 | Compare the airport leg and explain the fare, time and emissions trade-off. Show the endpoint map only if its approximation is clear. |
| 1:55–2:18 | Open Pune, point out local stops and compare one leg if verified. Explain that the itinerary prices local travel. |
| 2:18–2:48 | Explain the source badge and no-provider fallback. If available and verified, show a receipt whose totals match the current plan. An optional Match example illustrates a fictional Bengaluru cost split. |
| 2:48–3:00 | Invite one edit to the budget, departure time or city. |

## Judge Q&A

**What does the model do?** It interprets the request, proposes structured choices and helps explain them. TypeScript computes the fares, times and emissions from validated inputs.

**How accurate are the prices and times?** These are estimates based on local tariffs, road distances and other assumptions. Actual prices, availability and travel times vary. Point to the source and estimate labels.

**What does city coverage mean?** A listed city has seeded places and transport data. A cached directional estimate covers a particular ordered pair. Available fallbacks cover cache misses. Coverage varies by mode and landmark.

**Does the budget include intercity transport?** The plan budgets the local itinerary. Call out the intercity exclusion when it appears. Use the Pune-only prompt during the demo unless the intercity case passes on the preview.

**What if the model provider is unavailable?** Common requests can use the rule-based parser and planning template. Show whichever source the preview reports.

**Are the riders real?** Match illustrates potential costs with fictional Bengaluru profiles. The actual fare and savings depend on the trip.

**What does the CO₂ comparison mean?** It estimates emissions relative to taking cabs for the same legs.

## Offline contingency

Before presenting, run the integrated revision locally in `DEMO_MODE=true` without model provider keys. Rehearse both prompts with the uplink off. Use the source labels and totals shown in the local run. Keep a verified screen recording and screenshots of the original plan, adjusted budget, airport comparison and Pune plan. Use synthetic trip details. If tiles fail, use the itinerary and fare comparison.

## Evidence and recapture

On `main` 22ee6e9 (17 Dec, no AI key) the Bengaluru plan totals ₹2,925 against ₹3,000, then ₹4,365 at a ₹4,500 budget, and the airport comparison still gives ₹338 and 95 minutes. See [README.md](README.md) for every prompt.

For comparison, a historical API sample on Vercel commit `4d5f9f9` produced a ₹2,935 Bengaluru total against ₹3,000, then ₹4,375 when rebudgeted to ₹4,500. Its airport comparison returned ₹338 and 95 minutes from cache. The Pune plan totaled ₹3,174 and used local landmark IDs. The landmark response contained 31 cities and 605 landmarks. These are sampled historical values. Screenshots were unavailable for this evidence.

Before presenting, record the preview URL and commit, prompt, locale, source mode, routing source, budget, totals, first fare and time change, and warnings. Confirm the Bengaluru airport leg leaves at 22:00 and that Compare preserves cities, endpoints, party size and preferences. Confirm Pune membership, budget reset, and mobile readability. Show only verified optional features and use values from the current run.
