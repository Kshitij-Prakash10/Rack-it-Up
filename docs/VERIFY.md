# SmartJourney AI — Things to Verify by Hand

The research behind this plan was built from **search-result snippets**; direct fetches of the official site, Unstop, Google AI, Vercel, Supabase, OSM and Open-Meteo pages were blocked. Open each item below yourself, tick it, and write the finding + date in the "Result" column. If a result changes the plan, update the relevant doc in the same PR.

Priority: **P0** = tonight (Fri 11 Dec, before ~21:00 IST) · **P1** = before the feature it affects is built · **P2** = before the deck/video · **P3** = before semi-final / Demo Day.

## 1. Hackathon rules & logistics

| ✓ | Pri | Item | Current belief | Where to check | Result |
|---|---|---|---|---|---|
| [ ] | P0 | Submission cutoff & grace period | Sun 13 Dec 18:00 IST; grace unknown → we submit by 17:00 | Unstop event page, official site FAQ | |
| [ ] | P0 | Official deck template location | Required; location unknown | rackitup.karmaenterprises.tech, Unstop attachments/announcements | |
| [ ] | P0 | Theme field — single choice | One theme: AI for Everyday India | Unstop submission form | |
| [ ] | P1 | **Max 10 slides** | **UNVERIFIED** — not found anywhere | Template, Unstop FAQ, organizers | |
| [ ] | P1 | Pre-hack ideas / designs / research docs allowed | **UNVERIFIED**; rule says "All code must be written during the hackathon… pre-built projects are not" | Unstop rules; ask organizers (esp. if committing seed data or designs) | |
| [ ] | P1 | First commit must be after start | **UNVERIFIED**; no commit rule found. We comply anyway (code only after 18:00 Fri) | Unstop rules; organizers | |
| [ ] | P1 | Video host requirement (YouTube / Drive / Loom) | Unknown | Unstop submission form | |
| [ ] | P1 | Whether repo/deploy may change after the deadline (before 16 Dec) | Unknown → freeze prod on submission tag | Rules / organizers | |
| [ ] | P2 | README requirements | Unknown | Unstop / official site | |
| [ ] | P2 | Cash prize amounts; whether main and sponsor prizes stack | Unknown | Official site prize section (published 2–5 Dec) | |
| [ ] | P2 | Discord/WhatsApp community, organizer contact | Not found | Unstop announcements, email | |
| [ ] | P3 | Same weights in semi-final and Demo Day? | Unknown | Organizers | |
| [ ] | P3 | Demo Day format (slot length, tool) | "live online"; slot by email on 19 Dec | Email | |

## 2. Sponsors: Adaption & OxCode — not pursued (rows kept for reference only)

| ✓ | Pri | Item | Current belief | Where to check | Result |
|---|---|---|---|---|---|
| [ ] | P0 | **Adaption workshop date/time** | Unknown; attendance "a must" for Best Use of Adaption | Unstop announcements, email | |
| [ ] | P0 | **Adaption event referral link** — sign up **before** the workshop | Required per Unstop | Unstop announcements, email | |
| [ ] | P0 | Participant credit amount | $1,250 (official/Unstop) vs $250 + 3 months Premium (Eventopia) | Adaption dashboard after sign-up | |
| [ ] | P1 | Best Use of Adaption rubric | None published | Ask in workshop | |
| [ ] | P1 | Do credits cover Together AI fine-tuning compute? | Unknown | Workshop / Adaption docs | |
| [ ] | P1 | Adaption SDK current API (`datasets.invent`, `adapt`, `estimate=True`), auth key prefix `pt_live_`, base URL `api.prod.adaptionlabs.ai` | From docs snippets + third-party spec | docs.adaptionlabs.ai | |
| [ ] | P0 | OxCode internship opt-in (commits must go through the OxCode agent — cannot be added retroactively) | Team decision needed | Official site; team | |

## 3. LLM providers & SDK (volatile — check on build day)

| ✓ | Pri | Item | Current belief | Where to check | Result |
|---|---|---|---|---|---|
| [ ] | P0 | Gemini free-tier RPD/RPM per model | ~20 RPD Flash, ~500 RPD Flash-Lite (third-party, Sep–Nov 2026); per project | Google AI Studio rate-limit view | |
| [ ] | P0 | Current Gemini model IDs | Docs examples inconsistent (`gemini-3-flash-preview`, …) | AI Studio model list | |
| [ ] | P1 | Claim that Gemini 2.5 models shut down 16 Oct 2026 | Unverified blog | AI Studio / deprecations page | |
| [ ] | P0 | Groq free limits & which models support strict `json_schema` | Console only; ~30 RPM / ~1,000 RPD unconfirmed | console.groq.com limits + structured-outputs docs | |
| [ ] | P1 | Groq free-tier cut claimed for **14 Dec 2026** (lands in review window) | Unverified blog | Groq console / changelog | |
| [ ] | P1 | OpenRouter `:free` limits | 20/min; 50/day or 1,000/day after ≥10 credits | openrouter.ai docs / key endpoint | |
| [ ] | P0 | Vercel AI SDK version & structured API (`generateText` + `Output.object`; `generateObject` deprecated) | v6/v7 per docs | Installed package docs | |
| [ ] | P1 | `@ai-sdk/google` schema subset; PR #18325 `useResponseJsonSchema` shipped? | Not confirmed | github.com/vercel/ai | |
| [ ] | P1 | Default env var name for Google provider (`GOOGLE_GENERATIVE_AI_API_KEY`) | Believed default | AI SDK provider docs | |
| [ ] | P2 | `gemini-embedding-001` free quota | Unknown (paid $0.15 / 1M tokens) | AI Studio | |
| [ ] | P1 | Paid credit loaded ($5–10) on primary provider for final 12 h + 16–20 Dec | Plan | Provider billing | |

## 4. Hosting & external APIs

| ✓ | Pri | Item | Current belief | Where to check | Result |
|---|---|---|---|---|---|
| [ ] | P1 | Vercel Hobby function duration with Fluid compute | 300 s default/max; Edge must respond in 25 s | vercel.com/docs/functions/limitations | |
| [ ] | P2 | Vercel Hobby invocation/bandwidth quotas | Not retrieved | Vercel docs / dashboard | |
| [ ] | P1 | OSRM per-profile URLs on routing.openstreetmap.de (`/routed-car`, `/routed-foot`, `/routed-bike`) | **UNVERIFIED** — smoke-test first | curl one request | |
| [ ] | P1 | ORS Standard plan free (2,000/day, 40/min) | Official page says free; apis.io says paid | openrouteservice.org/plans, sign up | |
| [ ] | P1 | Nominatim full policy (no client autocomplete, caching) | Partially verified | operations.osmfoundation.org/policies/nominatim | |
| [ ] | P2 | Photon & Overpass usage policies | Not re-verified | photon.komoot.io, overpass-api.de | |
| [ ] | P1 | Open-Meteo request params & attribution text | Standard params unverified this session; CC BY 4.0 confirmed | open-meteo.com/en/docs, /terms | |
| [ ] | P1 | OpenFreeMap style URL (`https://tiles.openfreemap.org/styles/liberty`) | **UNVERIFIED** | openfreemap.org | |
| [ ] | P3 | Supabase pause (~1 week idle) — only if adopted | Confirmed via snippet | supabase.com docs | |

## 5. India data (see [DATA.md](DATA.md))

| ✓ | Pri | Item | Current belief | Where to check | Result |
|---|---|---|---|---|---|
| [ ] | P1 | Bengaluru metro fares in force (2025 vs 9 Feb 2026 +5%, "on hold" report) | Conflicting | BMRCL website fare calculator | |
| [ ] | P1 | Bengaluru metro zones above 6 km | Not in notes | BMRCL fare chart | |
| [ ] | P1 | Is the Bengaluru airport reachable by metro (hero leg)? | Not in notes | BMRCL network map | |
| [ ] | P1 | Bengaluru airport bus (Vayu Vajra) fare & late-night service | Not in notes | BMTC website | |
| [ ] | P1 | BMTC ordinary bus fare structure | Estimated (₹5–10 min + ₹1–2/km, cap ~₹30) | BMTC fare chart | |
| [ ] | P2 | Bengaluru auto base distance 2 km vs 1.9 km; waiting charge | Conflicting / single source | RTA notification / press | |
| [ ] | P2 | Delhi metro 12–21 km slab | ~₹43 estimate | DMRC fare chart | |
| [ ] | P2 | DTC free travel for women (pink ticket) | Unverified | Delhi Transport Dept | |
| [ ] | P2 | Cab per-km band (₹14–22/km, ₹50–100 base, ₹1–2/min) | Estimate | Spot-check fares in Uber/Ola/Namma Yatri apps for the hero leg (screenshot) | |
| [ ] | P2 | Vehicle capacity for split (auto 3, cab 4) | Assumption | State rules / common practice | |
| [ ] | P2 | Metro CO2 g/pkm (20–30 used) | Estimate | TERI Delhi per-passenger sheet, ITF-OECD LCA | |
| [ ] | P2 | Pitch stats (428.55 crore, 98% Indic, 1.4 km, +135%) | From snippets | Open each source in [DATA.md §7](DATA.md#7-pitch-statistics-problem-slide--open-sources-before-quoting) | |

## 6. Competitor hands-on checks (for slide 3, screenshot everything)

Run the same query in each: *"Airport to Indiranagar at 10 pm — cheapest vs fastest vs greenest, metro vs bus vs auto vs cab."*

| ✓ | Pri | Product | What to check | Result / screenshot |
|---|---|---|---|---|
| [ ] | P2 | Google Maps **Ask Maps** / Gemini in Maps | Does it rank modes by ₹ + time + CO2 and explain? Hindi/Hinglish? | |
| [ ] | P2 | **Namma Yatri / Namma Transit** | Fare comparison across auto vs metro? Reason given? | |
| [ ] | P2 | **Tummoc** | Same | |
| [ ] | P2 | MakeMyTrip **Myra** | Out of beta? Languages? Intra-city legs? | |
| [ ] | P2 | ixigo **TARA** | Intra-city mode comparison? | |
| [ ] | P2 | Mappls | Multimodal fares? CO2? | |
| [ ] | P2 | Buddy apps (Tourlina, YokeTrip, Hopsiko) | Any same-leg / fare-split matching? | |

Phrase the result as "we found no Indian app that…", never "first ever".
