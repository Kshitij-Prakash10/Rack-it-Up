# SmartJourney AI — India Seed Data Reference

> These numbers were collected on 11 Dec 2026, mostly from **search-result snippets**, not full page reads, so open the source before quoting one on a slide. They were the starting point: what the app charges today is in `data/seed/<city>/tariffs.json`, and [reports/semifinal-fare-evidence.md](../reports/semifinal-fare-evidence.md) lists what is still unconfirmed in each city.
>
> Legend: **OFFICIAL** = government-notified tariff (reported) · **REPORTED** = press report, may conflict · **ESTIMATE** = our assumption / derived, ship with `estimated: true` → UI shows "~₹ est."

Hero city: **Bengaluru**. The app prices rides in **35 cities** (see [Other cities](#other-cities-t71-t72)); this page covers the research for Bengaluru and Delhi.

---

## 1. Auto-rickshaw meter tariffs

| | Bengaluru | Delhi |
|---|---|---|
| Base | **₹36 for first 2 km** (was ₹30) | **₹30 for first 1.5 km** (was ₹25) |
| Per km after base | **₹18/km** (was ₹15) | **₹11/km** (was ₹9.50) |
| Night | **10 pm – 5 am: 1.5× fare** | **11 pm – 5 am: +25%** |
| Waiting | First 5 min free, then ₹10 per 15 min — single source, inconsistent date (**low confidence**) | ₹0.75/min |
| Luggage | — | ₹10 per large piece |
| Effective | Announced 14 Jul 2025, **effective 1 Aug 2025**, within BBMP limits; meters to be updated by 31 Oct 2025 | Notified **Jan 2023**; no later revision found |
| Status | OFFICIAL (reported). Some reports say base distance is **1.9 km**. Commuters report meters are rarely used in practice | OFFICIAL (reported). Delhi Tourism page shows obsolete rates — don't use it |
| Sources | [ThePrint](https://theprint.in/india/minimum-auto-fare-in-bengaluru-hiked-to-rs-36-for-first-2-kms-from-aug-1/2690204), [Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/auto-fares-in-bengaluru-to-increase-after-nearly-4-years-3609392), [Goodreturns](https://www.goodreturns.in/news/bangalore-auto-rickshaw-fare-hike-from-august-1-minimum-charges-raised-night-fare-surcharge-extra-ch-1442749.html), waiting: [India TV](https://www.indiatvnews.com/karnataka/bengaluru-auto-rickshaw-fare-hiked-here-what-you-will-pay-now-latest-updates-2025-07-15-998900), meters unused: [Deccan Herald](https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Fbengaluru%2Fauto-fares-up-by-rs-6-pointless-no-one-uses-meters-say-commuters-3634087) | [ThePrint](https://theprint.in/india/delhi-government-raises-auto-taxi-fares-rs-11-per-km-for-autos-rs-20-for-ac-taxis-beyond-initial-charges/1309382), [Business Today](https://www.businesstoday.in/amp/latest/story/auto-and-taxi-fares-hiked-in-delhi-check-new-rates-359828-2023-01-11) |

Formula: `fare = base + max(0, km − baseKm) × perKm`, then × night multiplier (+ optional waiting on `(trafficMinutes − freeFlowMinutes)`). UI tip worth showing: "meters are often not used; Namma Yatri shows fixed fares" (Namma Yatri says it uses government-mandated fares).

---

## 2. Metro fare slabs

### Bengaluru — Namma Metro (BMRCL) — **CONFLICTING, label "approx."**

| Distance | 2025 table (after 9 Feb 2025 revision) | Reported 9 Feb 2026 +5% revision |
|---|---|---|
| 0–2 km | ₹10 | ₹11 |
| 2–4 km | ₹20 | ₹21 |
| 4–6 km | ₹30 | ~₹32 (**ESTIMATE**, not reported) |
| 6 km → max | **not in notes** (10 distance zones in total) | **not in notes** |
| Maximum | ₹90 | ₹95 (beyond 25 km) |

- 9 Feb 2025: max went ₹60 → ₹90, min stayed ₹10, 10 zones; after backlash (13–14 Feb 2025) the hike was capped at 71.43%. — [Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/public-backlash-forces-namma-metro-to-revise-fares-hike-capped-at-7143-3404005), [TNM](https://www.thenewsminute.com/karnataka/metro-travel-in-bengaluru-to-get-costlier-with-5-fare-revision-starting-feb-9)
- 2025 slabs: [Storyboard18](https://storyboard18.com/trending/bengaluru-metro-fares-set-to-rise-again-travel-likely-to-cost-nearly-double-delhi-metro-87847.html)
- 2026 +5%: [OneIndia](https://www.oneindia.com/bengaluru/bmrcl-to-announce-revised-namma-metro-fares-today-hike-effective-february-9-7988743.html), [ThePrint](https://theprint.in/india/bengaluru-metro-fare-to-go-up-from-feb-9/2846432) — vs "kept on hold till further orders" (dated 8 Feb 2026): [Trayaan](https://www.trayaan.com/2026/02/bengaluru-metro-train-fares-to-be-hiked-from-9-february-2026-details.html?m=1)

**Decision:** C checks the BMRCL fare calculator in the first hours and fills the missing zones. Until then default to the **2025 table** (₹90 max) with `estimated: true` on zones above 6 km. Whether the airport is reachable by metro for the hero leg is **not in the notes — verify** (otherwise the "metro" option for the airport leg is metro + auto/bus access, or excluded).

### Delhi Metro (DMRC) — revised **25 Aug 2025** (first revision in ~8 years)

| Distance | Fare | Status |
|---|---|---|
| 0–2 km | ₹11 | REPORTED |
| 2–5 km | ₹21 | REPORTED |
| 5–12 km | ₹32 | REPORTED |
| 12–21 km | **~₹43** | **ESTIMATE** (2017 value ₹40 + ₹3) — unconfirmed |
| 21–32 km | ₹54 | REPORTED |
| > 32 km | ₹64 | REPORTED |
| Sundays & national holidays | up to 5 km ₹11 … above 32 km ₹54 | REPORTED |

Min ₹10 → ₹11, max ₹60 → ₹64; increases ₹1–₹4, up to ₹5 on Airport Express. Intermediate slabs come from one or two reports — verify against the DMRC chart. — [Asianet Newsable](https://newsable.asianetnews.com/india/delhi-metro-fare-hike-august-2025-revised-rates-new-slabs-articleshow-stnxmip), [Business Today](https://www.businesstoday.in/india/story/delhi-metro-fare-hike-dmrc-increases-prices-by-up-to-rs-4-from-aug-25-check-details-490867-2025-08-25), [Outlook India](https://www.outlookindia.com/national/delhi-metro-fare-hike-2025-new-minimum-and-maximum-ticket-prices-effective-25-august), [The Week](https://www.theweek.in/news/india/2025/08/25/delhi-metro-fare-hike-minimum-ticket-price-now-is-11-check-full-details-here.html)

Metro distance: straight-line or route distance between nearest stations (seeded station list; can be built from OSM `railway=station` + `station=subway` via Overpass offline). Add 5–8 min access/wait/egress plus walking legs.

---

## 3. City bus fares — **ESTIMATE**

| | Value | Status |
|---|---|---|
| BMTC / DTC-style non-AC | ₹5–10 minimum + ~₹1–2/km, capped ~₹30 | ESTIMATE, no primary source |
| AC buses | higher than non-AC cap | ESTIMATE |
| Delhi DTC women | free (pink ticket) | **UNVERIFIED** |
| Bengaluru airport bus (Vayu Vajra) | **not in notes** | must verify on BMTC site before demo |
| Bhubaneswar Mo Bus (reference only) | from ₹5, multiples of ₹5; day pass ₹40 non-AC / ₹60 AC (2019 revision) | OFFICIAL, old — [CRUT](https://www.capitalregiontransport.in/transit-services/mo-bus) |

GTFS: Delhi has official bus GTFS via [OTD](https://otd.delhi.gov.in/about) (key + terms). Bengaluru BMTC GTFS is only community-built ([Mobility Database mdb-2595](https://mobilitydatabase.org/feeds/gtfs/mdb-2595)) with "particularly unreliable" timings. **Do not attempt GTFS routing in 48 h.**

---

## 4. Cab (app aggregator) estimates — **ESTIMATE, always a range**

| Item | Value | Status |
|---|---|---|
| Sedan base | ₹50–100 | ESTIMATE |
| Per km | ₹14–22 | ESTIMATE |
| Per min | ₹1–2 | ESTIMATE |
| Surge | **1.0–2.0×**; cap = 2× state-notified base fare; off-peak ≥ 50% of base | OFFICIAL (MoRTH Motor Vehicle Aggregator Guidelines, Jul 2025) — [Business Standard](https://www.business-standard.com/india-news/cab-aggregators-surge-pricing-rapido-uber-ola-125070200228_1.html), [MoRTH PDF](https://morth.gov.in/sites/default/files/circulars_document/MV-Aggregators-Guidelines-2025%20-%20English%20and%20Hindi.pdf). Karnataka contests the surge clause |
| Delhi AC taxi | ₹20/km beyond initial charge (Jan 2023) | OFFICIAL (reported) — [ThePrint](https://theprint.in/india/delhi-government-raises-auto-taxi-fares-rs-11-per-km-for-autos-rs-20-for-ac-taxis-beyond-initial-charges/1309382) |
| Driver cancellation penalty | 10% of fare, capped ₹100 | OFFICIAL (MVAG 2025) |
| Bike taxi | ~₹25 base + ₹6–10/km; **banned in Karnataka from 16 Jun 2025** → exclude in Bengaluru | ESTIMATE / [Deccan Herald](https://www.deccanherald.com/india/karnataka/centres-guidelines-on-bike-taxis-not-binding-will-impact-drivers-karnataka-transport-federation-3615007) |

`low = baseLow + km·perKmLow + min·perMinLow` (surge 1.0); `high = (baseHigh + km·perKmHigh + min·perMinHigh) × surge` with surge = 2.0 in peak/night, 1.0–1.3 otherwise (design choice). No Uber/Ola rate cards or state app-cab per-km rates were found.

---

## 5. Speeds & traffic multipliers

Measured (TomTom 2025 via press):

| City | Congestion | Peak speed | Source |
|---|---|---|---|
| Bengaluru | 74.4% (2nd most congested globally) | 4.2 km in 15 min ≈ 16.6 km/h; rush avg 13.9 km/h; evening 13.2, morning 14.6 km/h. Traffic Police dispute: **18.2 km/h** vs TomTom 15.8 | [Down To Earth](https://www.downtoearth.org.in/urbanisation/bengaluru-kolkata-among-worlds-slowest-cities-as-india-ranks-high-on-congestion-index), [TomTom](https://www.tomtom.com/traffic-index/bengaluru-traffic), [Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/slow-traffic-bengaluru-cops-counter-tomtom-traffic-index-survey-numbers-3902490) |
| Delhi | 60.2%; 104 h lost/yr | rush avg ~21.5 km/h; evening 18.9 km/h | [Deccan Herald](https://www.deccanherald.com/india/india-second-most-congested-country-in-asia-delhi-third-among-metro-cities-in-nation-study-3871530) |
| Mumbai (reference) | 126 h lost/yr | avg 20.8 km/h | [Down To Earth](https://www.downtoearth.org.in/urbanisation/bengaluru-kolkata-among-worlds-slowest-cities-as-india-ranks-high-on-congestion-index) |

Seeded speeds (km/h, **ESTIMATE** derived from the above):

| Mode | Bengaluru peak / off-peak | Delhi peak / off-peak |
|---|---|---|
| Car / cab | 14 / 25 | 19 / 30 |
| Auto | car −5% | car −5% |
| Bus | ~10–12 + dwell | ~10–12 + dwell |
| Metro in-vehicle | ~32–35 (+5–8 min access/wait/egress) | same |
| Walk | 4.5–5 | 4.5–5 |
| Bicycle | 12–15 | 12–15 |

Traffic multiplier on OSRM free-flow car duration (**ESTIMATE** — calibrated so ~30–35 km/h free flow ÷ multiplier ≈ TomTom peak speed). UI must say **"est. traffic"**.

| Time | Bengaluru | Delhi |
|---|---|---|
| Late night (≈ 23:00–05:00) | 1.0 | 1.0 |
| Midday | 1.3 | 1.3 |
| 8–11 am, 5–9 pm | **1.8–2.2** (use 2.0) | **1.6–1.9** (use 1.75) |
| Other | 1.3 (assumption) | 1.3 (assumption) |

---

## 6. CO2 factors (g CO2 per passenger-km)

| Mode | g/pkm | Status | Source |
|---|---|---|---|
| Walk / cycle | 0 | — | — |
| City bus | ~15 (15.2 intracity) | SOURCED (2015 draft) | [India GHG Program](https://indiaghgp.org/sites/default/files/Road%20Transport%20Technical%20Paper.pdf); Mumbai LCA gives 17.2 |
| Auto-rickshaw | ~78 | SOURCED (LCA, g CO2-eq) | [Springer 2019](https://link.springer.com/doi/10.1007/s10098-018-01661-1) |
| Taxi / cab | ~85 | SOURCED (LCA) | [Springer 2019](https://link.springer.com/doi/10.1007/s10098-018-01661-1) |
| Cab solo private-car tailpipe | ~120–130 | **UNVERIFIED** — don't use as default | notes |
| Metro | ~20–30 | **ESTIMATE** — footnote; metro has lowest operating emissions per [ITF-OECD](https://www.itf-oecd.org/sites/default/files/docs/life-cycle-assessment-passenger-transport-india.pdf) but no sourced India g/pkm | — |
| Two-wheeler | ~35–45 | **UNVERIFIED** | — |
| Indian Railways | ~7.9 | SOURCED (excludes metro) | [India GHG Program rail](https://indiaghgp.org/sites/default/files/Rail%20Transport%20Emission.pdf) |

Use one basis (g/pkm, state occupancy assumptions in a tooltip). Badge: "Saved X kg vs all-cab".

---

## 7. Pitch statistics (problem slide) — open sources before quoting

| Stat | Caveat | Source |
|---|---|---|
| **428.55 crore** domestic tourist visits in 2025 | Visits, not people; Kumbh-inflated; MoT annual report gives lower provisional 4,132.8 M | [MoT Snapshot 2025](https://tourism.gov.in/sites/default/files/2026-06/Annual%20Tourism%20Snapshot%202025.pdf) |
| **98%** of internet users access Indic-language content (886 M users, IAMAI-Kantar 2024, released Jan 2025) | — | [Business Standard](https://business-standard.com/india-news/india-s-internet-users-to-exceed-900-mn-in-2025-driven-by-indic-languages-125011600835_1.html) |
| Average access distance to public transport **1.4 km**, mostly walked | survey | [CEEW](https://www.ceew.in/node/3484) |
| Solo women bus travellers on IntrCity **+135%** 2023→2025 | operator data | [Outlook Traveller](https://www.outlooktraveller.com/News/solo-confident-and-on-the-move-new-data-reveals-how-indian-women-are-redefining-travel) |
| 37% of students walk to their institution; 29.5% take buses (NHTS 2025-26) | factsheet not opened | [Deccan Chronicle](https://www.deccanchronicle.com/amp/southern-states/telangana/walk-still-leads-indias-school-commute-survey-1995296) |

---

## 8. Seed files

```
data/seed/<city>/               # 35 cities
  landmarks.json                # places with coordinates, aliases, metro access, public pickup flag
  places.json                   # itinerary candidates: cost, duration, best time slots, interests
  tariffs.json                  # auto, metro, bus, airport bus and cab fares, speeds, traffic, CO2, night rules
  profiles.json                 # Bengaluru only: fictional riders for Match
data/cache/osrm/<city>.json     # road distance and time for every landmark pair
data/india/atlas.json           # states and union territories for Explore India
data/fixtures/parse.json        # saved answers for DEMO_MODE
```

§8.1 and §8.2 below are the **original design**, written before the build. The fares ended up together in `tariffs.json`; the schemas in use are in `src/lib/seed/schemas.ts`.

### 8.1 Common provenance wrapper

```ts
// CONTRACT SPEC (src/lib/schemas/seed.ts)
Provenance = {
  sourceIds: string[],          // → common/sources.json
  effectiveFrom: string | null, // ISO date of tariff
  accessed: string,             // "2026-12-11"
  estimated: boolean,           // true → UI "~₹ est."
  confidence: "official" | "reported" | "estimate" | "low",
  note: string | null
}
```

### 8.2 Examples (values from §1–6)

`bengaluru/auto_tariff.json`
```json
{
  "city": "bengaluru", "mode": "auto",
  "baseFareInr": 36, "baseKm": 2, "perKmInr": 18,
  "night": { "from": "22:00", "to": "05:00", "multiplier": 1.5 },
  "waiting": { "freeMinutes": 5, "inrPer15Min": 10, "confidence": "low" },
  "provenance": { "sourceIds": ["theprint-blr-auto-2025"], "effectiveFrom": "2025-08-01",
    "accessed": "2026-12-11", "estimated": false, "confidence": "official",
    "note": "Some reports say base distance 1.9 km; meters rarely used in practice" }
}
```

`bengaluru/metro_fares.json`
```json
{
  "city": "bengaluru", "activeTable": "2025",
  "tables": {
    "2025": [ {"maxKm": 2, "fareInr": 10}, {"maxKm": 4, "fareInr": 20}, {"maxKm": 6, "fareInr": 30},
              {"maxKm": null, "fareInr": 90, "estimatedGap": true} ],
    "2026": [ {"maxKm": 2, "fareInr": 11}, {"maxKm": 4, "fareInr": 21}, {"maxKm": null, "fareInr": 95} ]
  },
  "provenance": { "sourceIds": ["storyboard18-bmrcl-2025", "theprint-bmrcl-2026", "trayaan-bmrcl-hold"],
    "effectiveFrom": "2025-02-09", "accessed": "2026-12-11", "estimated": true, "confidence": "reported",
    "note": "Zones above 6 km missing — fill from BMRCL calculator; 2026 revision reportedly on hold" }
}
```

`bengaluru/cab_estimates.json`
```json
{
  "city": "bengaluru", "vehicle": "sedan",
  "baseInr": [50, 100], "perKmInr": [14, 22], "perMinInr": [1, 2],
  "surge": { "min": 1.0, "max": 2.0, "peakAndNight": 2.0, "legalCapNote": "MoRTH MVAG 2025: ≤2× state base fare" },
  "provenance": { "sourceIds": ["bs-mvag-2025"], "effectiveFrom": null, "accessed": "2026-12-11",
    "estimated": true, "confidence": "estimate", "note": "No published aggregator rate cards" }
}
```

`common/co2_factors.json`
```json
{
  "unit": "gCO2_per_pkm",
  "factors": {
    "walk":  { "value": 0,  "estimated": false },
    "bus":   { "value": 15, "estimated": false, "sourceIds": ["indiaghgp-road-2015"] },
    "auto":  { "value": 78, "estimated": false, "sourceIds": ["springer-mumbai-lca-2019"] },
    "cab":   { "value": 85, "estimated": false, "sourceIds": ["springer-mumbai-lca-2019"] },
    "metro": { "value": 25, "estimated": true,  "sourceIds": ["itf-oecd-india-lca"], "note": "range 20–30, no sourced India figure" }
  }
}
```

`bengaluru/landmarks.json` (shape)
```json
[{ "id": "blr-airport", "name": "Kempegowda International Airport", "lat": 0, "lon": 0,
   "category": "transport_hub", "publicPickup": true, "aliases": ["airport", "KIA", "BLR"] }]
```
Coordinates: fill from OSM/Nominatim **once, offline**, and commit (≤ 1 req/s, custom User-Agent). `aliases` lets code (not the LLM) resolve "airport" → `blr-airport`.

The planetarium, Vidyarthi Bhavan, Ranga Shankara and Someshwara Temple have dedicated venue coordinates. OpenStreetMap supplies the venue points and OSRM supplies the directional road estimates. [Planetarium](https://www.openstreetmap.org/way/38871248) · [Vidyarthi Bhavan](https://www.openstreetmap.org/node/4447135317) · [Ranga Shankara](https://www.openstreetmap.org/node/1732931230) · [Someshwara Temple](https://www.openstreetmap.org/way/169709282)

`bengaluru/profiles.json` (shape — **fictional, labelled demo data**)
```json
[{ "id": "p-017", "firstName": "Ananya", "college": "Demo College of Engineering",
   "ageBand": "18-21", "gender": "woman", "sameGenderOnly": true, "discoverable": true,
   "homeCity": "Bhopal", "interests": ["street food", "museums", "photography"],
   "dailyBudgetInr": 1500, "style": "budget", "languages": ["hi", "en"],
   "plannedLegs": [{ "fromLandmarkId": "blr-airport", "toLandmarkId": "blr-indiranagar-hostel", "departAt": "22:05" }],
   "embedding": null, "isDemo": true }]
```
Rules: ~40 profiles; mix of genders/age bands/styles; ≥ 2 women students on Airport → Indiranagar within 20 min of 22:00 for the hero; legs store **time of day only** so they match on any date (incl. 20 Dec); use clearly fictional names and generic/fictional colleges (don't imply real institutions endorse the app).

All seed files are validated by Zod at load (`src/lib/seed/load.ts`) and by one Vitest test, so a bad edit fails CI, not the demo.

## Other cities (T71, T72)

- Landmark coordinates: OpenStreetMap via Nominatim (© OpenStreetMap contributors, ODbL), Wikipedia coordinates where OSM had no match, and a hand-entered point for 11 places neither matched (listed in the T72 PR). Each match was accepted only within a few km of our own estimate.
- Road distance and time between every landmark pair: OSRM table service on OSM data, stored in `data/cache/osrm/<city>.json`.
- Entry fees, meal costs and stays: typical prices, marked `costEstimated`. Auto fares: published city notices where known (`confidence: reported`), otherwise estimates. Metro slabs only for Delhi, Hyderabad, Chennai and Kolkata.


### Indore, Visakhapatnam, Srinagar and Leh (added 17 Dec 2026)

- **Coordinates.**
  - Every point was checked against OpenStreetMap (Nominatim).
  - Airports use the terminal, not the middle of the airfield. Leh's airfield point routed 11 km round the runway; the terminal gives 5 km to the bazaar.
  - Six points OSM couldn't name were checked by reverse lookup and kept: Chappan Dukan, Srinagar's TRC, Chashme Shahi, Pari Mahal, the Hall of Fame and the Indus–Zanskar confluence.
- **Visakhapatnam airport.** Scheduled flights moved to the new Alluri Sitarama Raju International Airport at Bhogapuram on 17 Aug 2026 ([TravelBiz Monitor](https://travelbizmonitor.com/top-stories/bhogapuram-airport-begins-operations-august-17-flights-from-visakhapatnam-to-shift/)). It is about 45 km north of the city, and the seed uses it. The old airport (INS Dega) keeps only non-scheduled flights.
- **Auto fares:**

| City | Fare used | Confidence | Source |
|---|---|---|---|
| Indore | ₹27 for the first 1.5 km, then ₹18/km; nights +20% | reported | [The Hitavada, Dec 2022](https://thehitavada.com/Encyc/2022/12/8/RTO-to-launch-drive-to-compel-auto-rickshaw-drivers-to-ply-by-meter.html); night surcharge from the earlier [Free Press Journal](https://www.freepressjournal.in/indore/indore-now-shell-out-more-money-to-commute-in-auto-rickshaws) report (₹20 first km, ₹17/km). No newer RTO notice found. |
| Visakhapatnam | ₹20 for the first 1.5 km, then ₹15/km | reported | [Asianet Newsable](https://newsable.asianetnews.com/andhra-pradesh/visakhapatnam-brings-relief-to-commuters-with-digital-meters-for-autos), digital meters |
| Srinagar | ₹40 for the first 1.5 km, then ₹20/km | estimate | No published tariff; autos run without meters |
| Leh | not offered | — | Leh has no autos (added to `NO_AUTO_CITIES` with Darjeeling and Shimla) |

- **Leh taxis.** Taxis are union-run at card rates: around ₹600 for an airport drop within about 7 km, 2025–26 ([rate list](https://discoverwithdheeraj.com/leh-ladakh-taxi-rates/)). The cab range is raised to match (₹150–250 base, ₹30–45/km), as an estimate.
- **Leh airport leg.** There is no airport bus. Local buses towards Spituk pass the airport gate, so the airport-bus option is priced as that bus (₹20–40, long waits), with `confidence: low`.
- **Srinagar.** The shikara ride uses the J&K Tourism 2023 card, about ₹700 per boat-hour ([IBTimes](https://ibtimes.co.in/rate-list-shikaras-dal-lake-2023-check-out-rates-fixed-by-jk-tourism-dept-details-859569)), marked estimated. Mughal garden fees (~₹24), the Tulip Garden (~₹75) and stays are typical prices.
- **Metro.** None of the four is offered:
  - Indore's first metro stretch is short and away from the centre.
  - Visakhapatnam, Srinagar and Leh have no metro.
