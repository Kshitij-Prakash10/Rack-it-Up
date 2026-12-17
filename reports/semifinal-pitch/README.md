# SmartJourney AI: semifinal pitch pack (judge-led demo)

Builds on [docs/DEMO_AND_PITCH.md](../../docs/DEMO_AND_PITCH.md). The Priya story stays as the opener, then the judges pick the next trip from our tested set.

> **Numbers recaptured on 17 Dec 2026 from `main` 22ee6e9.** Capture them again if the planner or fares change.
> Capture setup: local `pnpm build && pnpm start -p 3415`, **no AI key** (rule-based parser and planner, offline badge on), `DEMO_MODE` off, routing from the committed OSRM cache. Section 3 and the hero numbers were recaptured on 17 Dec 2026. Raw output: [observed.json](observed.json). Prompts: [prompts.json](prompts.json). To recapture: `node reports/semifinal-pitch/capture.mjs <base-url> > observed.json` (calls `/api/parse` then `/api/plan`, about 1 request per second, 46 requests in total; the local default limit is 60 per 10 min per route, so restart the local server or set `RATE_LIMIT_PER_10MIN` before a second full run).

---

## 1. Five-minute run-of-show

| Time | Beat | Who / screen | Say (key lines) |
|---|---|---|---|
| 0:00–0:30 | **Hook** | Presenter. Landing page already open. | "Priya, 20, lands at Bengaluru airport at 10 pm with ₹3,000 for two days. Metro, bus, auto, cab? Every app shows its own options. None tells her which is cheapest and sensible at night, or why." |
| 0:30–1:00 | **Problem** | One slide, three stats max (deck slide 2). | "Booking apps sell trips. Maps shows routes. Nobody decides, explains and helps you split the cost, in the language you think in." |
| 1:00–2:00 | **Plan → Move → Match** on the hero (S01) | Driver pastes S01. | Plan: "2 days, **₹2,925 of ₹3,000**, activities and food ₹1,950, getting around ₹975. Labelled estimates, added up by our code." Move (Compare, airport leg, 22:00): "**Airport bus + auto ₹338 ~est., 95 min**; Cab (app) ₹795–2,152 ~est. Reason: *Airport bus + auto is the cheapest option: ₹338 est., 95 min. Cab (app) is 45 min faster but costs about ₹1,136 more.*" Slider to ₹4,500: "**₹4,375**, first change Airport bus + auto → Cab (app), +₹1,136, 45 min faster." Match: "Three fictional demo students, Ananya, Meera, Riya, within 10 minutes. Cab split four ways: **₹199–538 each ~est.**, a range that includes the solo bus fare." |
| 2:00–3:30 | **Judge challenge** | Presenter hands over; the driver pastes from section 3. | "Now you choose. Pick a city from this card and give us days and a budget." Run at most **two** judge trips. For each, read the chips aloud (city, days, budget), the total vs budget, then tap Compare on one leg. If a judge goes off-card, use the graceful lines in section 2. |
| 3:30–4:15 | **Fallback drill** | Point at the "AI offline — rule-based mode" badge (it is already on in this setup). | "Everything you just saw ran with the AI switched off. The language model only reads intent and phrases reasons. Every rupee, minute and gram of CO2 comes from tested TypeScript, so when the AI is down the numbers do not change, only the wording." |
| 4:15–4:40 | **6-language moment** | Switch the language picker (section 6). | "Same plan, six interface languages: English, हिन्दी, ಕನ್ನಡ, தமிழ், తెలుగు, मराठी." |
| 4:40–5:00 | **Close** | Hero Plan screen, CO2 line. | "**3.4 kg less CO2** than a cab everywhere (3.5 kg vs 6.9 kg, estimated). Cheaper, cleaner, explained. Others sell trips; Maps shows routes; we decide, explain and split. SmartJourney AI." |

Hero CO2 numbers (S01): plan 3,454 g, all-cab 6,868 g, so 3,414 g (about 50%) less, estimated.

**Matches the demo script:** [docs/DEMO_AND_PITCH.md](../../docs/DEMO_AND_PITCH.md) was updated from the same build: ₹2,925 for the hero plan and ₹4,365 after raising the budget to ₹4,500. With an AI key the plan can pick other places, so read numbers only from the screen in front of you.

---

## 2. Judge challenge card

Print this card or show it as one slide while the judges choose.

> **"Give us a trip in one of our cities: city + days + budget. Add an interest if you like."**
> Examples: *"Jaipur 3 days, 5000, forts and markets"* · *"Howrah station se Sudder Street, 2 din Kolkata, budget 3500"*

**Reliable cities for the challenge** (all tested, section 3): Bengaluru, Delhi, Mumbai, Jaipur, Chennai, Kolkata, Agra, Goa, Varanasi, Hyderabad, Mysuru, Kochi, Amritsar, Rishikesh. The app has seed data for 31 cities, but stay on these 14 for the live challenge.

**Request shapes that work** (in the fallback build):

| Shape | Example | What happens |
|---|---|---|
| City tour: `<City> <N> days budget <amount>, <interest>` | `Goa 3 days, budget 6000, beaches and cafes` | Day-by-day plan with every ride priced, total vs budget. Plan starts 09:30 from a seeded budget stay. |
| Arrival or transfer: `<Place A> se <Place B> <time>, <N> din <City>, budget <amount>` | `New Delhi station se Paharganj subah 9 baje, 2 din Delhi, budget 4000` | First leg A → B at the stated time, then the city plan. |
| Single ride: `<City> 1 din, <A> se <B>, budget <amount>, <time>` | `Mumbai 1 din, CSMT se Gateway of India, budget 1500, subah 10 baje` | One priced ride (good lead-in to Compare). |
| Hinglish or English | Both | Parsed by the rule-based parser when there is no AI key. |

**Phrasing tips for the driver** (rephrase a judge's words before pasting, and say you are doing it):
- Write **"budget 3000"**, "under 3000" or "with 5000 rupees". "with 3000" alone is not read as a budget (X06).
- Name **interests** (heritage, temples, food, cafes, beaches, forts, markets), not specific attractions. Named sights such as Wagah or a zoo are not guaranteed to appear (X08).
- A **start time** works in a city tour ("at 5 pm") and with "A se B" (arrival/transfer). Without one, the plan starts at 09:30.
- Use Latin script for the request. Devanagari city names are not recognised by the fallback parser (X05).
- One city per request. Travel between cities is out of scope.
- Group trips: totals include every person, so give a group budget. Udaipur for 4 at ₹12,000 fits (X07).

**Graceful lines** (memorise):
- Unsupported city (for example Surat): *"We don't have seed data for Surat yet, so we won't guess. Here is the same request in one of our cities."* The app says the same if you enter it (X02). Then paste the nearest card city.
- Between cities (for example Hyderabad → Varanasi): *"Getting between cities isn't covered yet. We plan once you arrive."* Then run a Varanasi city tour (S10).
- Evening start (for example 5 pm): the plan now starts at that time. Don't promise a particular starting place in a city tour (X03).
- Specific attraction we don't schedule: *"The plan picks from our seeded places for that interest. Here is what it chose and why."*
- "Is the fare real?" *"Auto fares follow the official tariff. Metro, bus and cab are labelled estimates, marked ~₹ est."*
- "Is the matcher safe?" *"It is safety-by-design: opt-in same-gender filter, first name and college only, public pickup points, report and block. Not a guarantee, and every profile here is fictional demo data."*

---

## 3. Tested prompt set (the brief's "safe set")

Captured on 17 Dec 2026 from `main` 22ee6e9. All rows: `/api/parse` source `fallback`, `/api/plan` HTTP 200 source `fallback`. Totals are in rupees, estimates included (show as ~₹ est.). "Legs" = priced rides.

| ID | Prompt (paste exactly) | City | Days | Budget | Total (activities + transport) | Within budget | Legs | First ride |
|---|---|---|---|---|---|---|---|---|
| S01 | Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye | Bengaluru | 2 | 3,000 | **2,925** (1,950 + 975) | yes | 9 | Airport → Indiranagar 22:00, Airport bus + auto ₹338 |
| S02 | New Delhi station se Paharganj subah 9 baje, 2 din Delhi, budget 4000, heritage aur street food | Delhi | 2 | 4,000 | **2,558** (2,065 + 493) | yes | 10 | NDLS → Paharganj 09:00, Walk ₹0 |
| S03 | Mumbai 2 days budget 4000, street food and sea face | Mumbai | 2 | 4,000 | **2,790** (1,860 + 930) | yes | 9 | Colaba → Gateway 09:30, Auto ₹27 |
| S04 | Mumbai 1 din, CSMT se Gateway of India, budget 1500, subah 10 baje | Mumbai | 1 | 1,500 | **40** (0 + 40) | yes | 1 | CSMT → Gateway 10:00, Auto ₹40 (single ride) |
| S05 | 3 days in Jaipur with 5000 rupees, forts and markets | Jaipur | 3 | 5,000 | **4,065** (2,460 + 1,605) | yes | 14 | Bani Park → City Palace 09:30, Auto ₹48 |
| S06 | Chennai 2 days budget 4000 temples and beach | Chennai | 2 | 4,000 | **3,761** (1,950 + 1,811) | yes | 9 | T. Nagar → Kapaleeshwarar 09:30, Auto ₹180 |
| S07 | Howrah station se Sudder Street, 2 din Kolkata, budget 3500, street food | Kolkata | 2 | 3,500 | **2,147** (1,950 + 197) | yes | 10 | Howrah → Sudder St 09:30, Metro + walk ₹10 |
| S08 | Agra Cantt se Taj Mahal subah 7 baje, 1 din Agra, budget 2000 | Agra | 1 | 2,000 | **102** (0 + 102) | yes | 1 | Agra Cantt → Taj 07:00, Auto ₹102 (single ride) |
| S09 | Goa 3 days, budget 6000, beaches and cafes | Goa | 3 | 6,000 | **4,361** (2,550 + 1,811) | yes | 12 | Anjuna → Panaji 13:00, Bus + walk ₹30 |
| S10 | Varanasi 2 din ghat aur temple, budget 2000 | Varanasi | 2 | 2,000 | **1,440** (1,170 + 270) | yes | 8 | Assi → Durga Kund 09:30, Walk ₹0 |
| S11 | Hyderabad 2 days under 3500, heritage and biryani | Hyderabad | 2 | 3,500 | **2,736** (1,915 + 821) | yes | 9 | Ameerpet → Salar Jung 09:30, Metro + walk ₹47 |
| S12 | Mysuru one day, palace and food, budget 1500 | Mysuru | 1 | 1,500 | **718** (470 + 248) | yes | 5 | Gokulam → Palace 09:30, Auto ₹91 |
| S13 | Kochi 2 days budget 3000, Fort Kochi heritage and cafes | Kochi | 2 | 3,000 | **2,045** (1,905 + 140) | yes | 7 | Fort Kochi → Kashi Art Cafe 13:00, Walk ₹0 |
| S14 | Amritsar 1 day Golden Temple, budget 1500 | Amritsar | 1 | 1,500 | **467** (250 + 217) | yes | 5 | Ranjit Avenue → Mata Lal Devi 09:30, Auto ₹38 |
| S15 | Rishikesh 2 days budget 2500, ghats and cafes | Rishikesh | 2 | 2,500 | **1,112** (1,000 + 112) | yes | 8 | Tapovan → Laxman Jhula 09:30, Walk ₹0 |

15 prompts, 14 cities, 15/15 within budget. Notes the driver should know:
- S01 shows "Adjusted 1 ride to fit your ₹3,000 budget" and the night-rules note. That is the planner working, not an error.
- S09 says it left out the Arambol sunset on day 3 because it could not be scheduled before midnight. It is an honest warning; mention it if asked.
- S04 and S08 are single rides (total = one fare). Use them to lead into **Compare**, not as "trip plans".
- Move outside Bengaluru also works: Delhi NDLS → Red Fort at 09:00 gave 5 options (Metro + walk ₹21, 20 min recommended; auto about ₹57 more). Captured on 16 Dec.
- **Match has profiles for Bengaluru only.** In Delhi it returned 0 companions (with a cab split estimate). Show Match only on the hero.

### Earlier problem prompts, checked again

Run on 17 Dec 2026 from `main` 22ee6e9 in the rule-based build. With an AI key the request may be read better.

| ID | Prompt | What happens now | Use it live? |
|---|---|---|---|
| X01 | Hyderabad se Varanasi 2 din, budget 5000 | Varanasi plan, ₹1,447, with a note that travel from Hyderabad isn't included | Yes, if you explain the note |
| X02 | Surat 2 days budget 3000 | **Fixed:** a clear "We can't plan Surat yet" message with the covered cities | Yes |
| X03 | Bengaluru 1 day from Majestic at 5 pm, budget 1500 | **Partly fixed:** the plan starts at 17:00, but from Indiranagar, not Majestic | No |
| X04 | Bengaluru 1 day Bannerghatta sightseeing budget 2000 | Still no Bannerghatta stop. "Plan 1 day of sightseeing from Koramangala to Bannerghatta Biological Park, budget 2500" does work. | Use the longer wording |
| X05 | दिल्ली में 2 दिन घूमना है, बजट 4000 | Still plans Bengaluru: the rule-based parser doesn't read Devanagari city names | No |
| X06 | Kochi 2 days with 3000, Fort Kochi and backwaters | Plans Kochi, but "with 3000" is still not read as a budget | Say "budget 3000" |
| X07 | Udaipur 2 din, lakes aur palace, budget 12000, hum 4 dost | **Fixed:** 4 people, ₹10,906, within budget | Yes |
| X08 | Amritsar 1 day Golden Temple and Wagah, budget 1500 | Still no Wagah stop | No |

---

## 4. Backup plan

| Failure | What the audience sees | What we do | Line |
|---|---|---|---|
| **No AI key / provider down** | "AI offline — rule-based mode" badge; reasons in template wording | Nothing: this pack was captured in that mode. All tested-set numbers stay the same. | "The AI is off. The numbers did not move, because the AI never computes them." |
| **OSRM down** | Routes come from the committed OSRM cache (`routingSource: cache` on every capture here); straight-line estimate only as a last fallback | Stay on the tested cities and prompts. If a leg shows a straight-line note, say so. | "Routing falls back from our cached road routes to a straight-line estimate, and says so." |
| **Map tiles blocked** | Grey or empty map; plan, Compare, slider and Match still work | Scroll past the map; don't reload repeatedly. | "Tiles are blocked on this network; the plan doesn't depend on them." |
| **Wi-Fi gone** | Prod URL fails | 1) Phone hotspot. 2) Local `pnpm start` on the presenter laptop (already built, no key needed; this is exactly the capture setup). 3) Submitted video, cued at the Move step. 4) Deck slide 5 screenshots. | "Let me switch to the local build: same code, no AI key." |
| Rate limited ("Too many requests") | Error card | Wait or switch to the local build. Prod allows 60 requests per 10 min per route by default; rehearsals count. | — |

Before going on: open `/api/health` (expect `ok: true`), pre-open tabs on the hero Plan and Move screens, and paste prompts from this file, not by typing.

---

## 5. Claims checklist (AGENTS.md rule 12)

Tick each before the semifinal. Applies to slides, voiceover, answers and chat.

- [ ] Never say **"live traffic"**. Say "estimated traffic" (the UI shows "est. traffic").
- [ ] Never call the product, a route or a companion **"safe"** or "safest". Say "night rules" or "sensible at night". (The hero prompt contains the user's words "safe travel chahiye"; the app answers with night rules, not a promise. The "Safety first" preference is a ranking choice, not a guarantee.)
- [ ] Never say **"verified"** (profiles, fares or users).
- [ ] Never say **"ONDC-integrated"**. At most "ONDC-ready ticketing" on the roadmap slide.
- [ ] Never say **"first ever"**. Say "we found no Indian app that…" only with the comparison slide.
- [ ] Every estimated fare is read as "about" and shown as **~₹ est.**. Only the auto meter follows an official tariff.
- [ ] **Match is fictional demo data**: say "fictional demo profiles" every time Match appears ("Demo data — fictional" label on screen). Bengaluru only.
- [ ] **31 cities ≠ full door-to-door coverage.** Say "seed data for 31 cities: curated places, fares and routes", never "works anywhere in India" or "every route in 31 cities". Travel between cities is not covered.
- [ ] CO2 figures are estimates versus an all-cab baseline.
- [ ] Every number spoken comes from the screen in front of you, captured in the same mode (see the drift alert in section 1).
- [ ] Footer credits stay visible: © OpenStreetMap contributors, Open-Meteo CC BY 4.0, map tile provider.

---

## 6. Six-language moment

Interface languages (`src/i18n/config.ts`): **en, hi, kn, ta, te, mr**. Checked locally: the landing page returns HTTP 200 with the matching `<html lang>` for all six (via the `sj-lang` cookie).

Script (about 25 seconds, on the hero Plan screen):
1. "Priya typed in Hinglish." (Plan from S01 is on screen.)
2. Open the language picker and step through हिन्दी → ಕನ್ನಡ → தமிழ் → తెలుగు → मराठी → English.
3. Point at the button and badge changing, for example the submit button "मेरी ट्रिप प्लान करें" (hi), "ನನ್ನ ಟ್ರಿಪ್ ಯೋಜಿಸಿ" (kn), and the offline badge "AI बंद — नियम-आधारित मोड" (hi).
4. "Same numbers in every language, because the numbers come from code."

Limits to respect: the interface switches language; place names and some generated sentences (for example the Move reason) may stay in English. Type the request in Hinglish or English, not Devanagari (X05). Don't claim "six-language AI" or translation of every word. Rehearse on the integrated preview and drop any language whose screen looks mixed.

---

*Captured on 17 Dec 2026 from `main` 22ee6e9. Capture again after any planner or fare change.*
