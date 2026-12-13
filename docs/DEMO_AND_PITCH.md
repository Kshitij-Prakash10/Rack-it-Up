# SmartJourney AI — Demo, Video & Pitch

Judging: **30% working deployed demo · 25% impact · 25% technical depth · 20% presentation** (official site + HackerMate). Half the score is the live link plus the story — one sharp journey beats three half-apps.

**Positioning line:** *SmartJourney AI — the neutral, budget-first co-pilot for India's students and solo travellers. It shows the cheapest sensible way to get there, with night rules, explains why, and finds someone to split it with — in Hinglish.*

**Comparison line (rehearse it):** *"Myra and TARA sell you trips. Maps shows you routes. We decide, explain, and split."*

---

## 1. The Priya story (hero journey)

*Priya, 20, a student from Indore, lands at Bengaluru airport at **10 pm** with **₹3,000** for two days.*

**Hero prompt (paste it, don't type it; it is also landing chip 1):**

> **Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye**

Every number below was observed on 13 Dec 2026 on branch `d/T56-script-docs` (main `36f4680` + T66), `pnpm build && pnpm start`, **no LLM key, offline mode** (rule-based parser and planner). Re-captured after the road-routing update: every distance and drive time now comes from real OpenStreetMap road routes (committed OSRM cache, all 1,260 landmark pairs). Screenshots are in the T66 PR. **Re-capture on prod in the mode you record** before reading any number aloud (see the recording-mode note below).

| Step | What she does | What the app shows (observed) | Module | "Why it matters" line |
|---|---|---|---|---|
| 1 | Pastes the hero prompt | Chips: Bengaluru · 2 days · ₹3,000 · 🌙 Night rules on · Start 22:00 Airport → Indiranagar. 2-day plan, **₹2,896 / ₹3,000** (₹104 under): activities & food ₹2,000, getting around ₹896 | **Plan** | "The AI understands her; the numbers come from code." |
| 2 | Taps **Compare** on Day 1 leg **Airport → Indiranagar, 22:00** (Airport bus + auto · ₹338 ~est. · 1 h 35 min · 693 g CO2) | **2 options**: #1 **Airport bus + auto ₹338 ~est., 1 h 35 min, 693 g**, 🌙 Night bus chip; #2 **Cab (app) ₹795–2,152 ~est., 50 min, 3.0 kg**. Reason: *"Airport bus + auto is the cheapest option: ₹338 est., 95 min. Cab (app) is 45 min faster but costs about ₹1,136 more."* | **Move** | "A neutral referee with a reason." |
| 3 | Drags the budget **₹3,000 → ₹4,500** | *"Upgraded 4 rides for ₹1,535 more than your original plan. New total ₹4,493, ₹7 under your ₹4,500 budget."* First diff row: **Airport bus + auto → Cab (app) +₹1,135 (−33 min)** | Plan × Move | "Budget-*reactive*, not just budget-aware." |
| 3b | (Only if asked) drags to the minimum | *"Saved ₹226 … New total ₹2,650"* — the floor. *"These are already the cheapest sensible rides. To go lower, drop a paid activity or a day."* | Plan | "It tells you honestly when a budget can't work." |
| 4 | **Find someone to split this ride** (Woman, Women only on by default) | 3 fictional students on her leg: **Meera** (21:50, 10 min apart), **Ananya** (22:00, same time), **Riya** (22:10, 10 min apart). *"Estimated cab fare for 4 riders: ₹197–535 each"*, total fare ₹788–2,137 ~₹ est.; solo estimate *Airport bus + auto: ₹328*; *"The range includes the solo estimate. Savings depend on the final fare."* | **Match** | "Split the ride, not your safety." |
| 5 | Back on Plan | *"3.8 kg less CO2 than going everywhere by cab (53%). 3.3 kg vs 7.1 kg all-cab · estimated"* | All | "Good for her wallet and the city." |

Profiles are labelled **Demo data — fictional**. Night rules: after 21:00, long walks (> 500 m) are excluded and late buses rank lower; the 24-hour airport bus still wins on cost.

---

## 2. Timed video script (target 2:50; ≤ 3:00 hard limit)

Rules: product on screen within seconds, **no logo intro**; voiceover explains *why*, not *what*; no terminal/code; captions on; 1080p screen capture.

| Time | Screen | Voiceover / on-screen numbers |
|---|---|---|
| 0:00–0:15 | Title card over the landing page | "Priya, 20, lands at Bengaluru airport at 10 pm with ₹3,000 for two days. Metro, bus, auto, cab? Every app shows its own options. None tells her which is cheapest and sensible at night, or why." |
| 0:15–0:30 | Plan → Move → Match diagram | "SmartJourney is a neutral referee: it plans the trip, compares every way to get there, explains the pick, and finds someone to split with." |
| 0:30–0:55 | Paste the hero prompt → chips → plan | "She types in Hinglish. The AI only turns that into these constraints. Two days, **₹2,896 of her ₹3,000**: ₹2,000 for activities and food, ₹896 getting around, all labelled estimates and added up by our code." |
| 0:55–1:25 | Click **Compare** on the airport leg → Move | "Airport to her hostel at 10 pm, ranked. The airport bus plus an auto: **₹338, about an hour and a half**. A cab: **₹795 to ₹2,152**." Read the reason as shown (with an AI key the wording differs, the numbers don't): *"Airport bus + auto is the cheapest option: ₹338 est., 95 min. Cab (app) is 45 min faster but costs about ₹1,136 more."* Point at "est. traffic" and the 🌙 Night bus chip: "After 9 pm late buses rank lower, but the 24-hour airport bus still wins on cost." |
| 1:25–1:50 | Back to Plan → drag the slider to ₹4,500 | "More money? Drag the budget. It moves her into a cab from the airport, **₹1,135 more and 33 minutes faster**, and shows every change: **₹4,493, ₹7 under**." |
| 1:50–2:15 | "Find someone to split this ride" → Match | "Three students on her leg within 20 minutes: Meera, Ananya, Riya — fictional demo profiles. Split four ways, the cab is about **₹197 to ₹535 each**, a range that includes the bus fare. First name and college only, masked requests, official pickup point, share-trip and report." |
| 2:15–2:35 | Architecture slide | "The LLM never does arithmetic. It parses intent and phrases the reason; a validator rejects any number our tested TypeScript scorer didn't produce — **200 unit tests**. Official auto tariff; metro, bus and cab are labelled estimates. If the AI is down, a rule-based parser and template take over — you just saw that badge." |
| 2:35–2:50 | Plan CO2 line → close | "**3.8 kg less CO2** than going everywhere by cab — **53%** less. Cheaper, cleaner, in her language. Myra and TARA sell trips; Maps shows routes; we decide, explain and split. SmartJourney AI." |

**Never say:** "safe" or "safest" (say "night rules" / "sensible at night"), "live traffic" (say "estimated traffic"), "cheaper than the bus", "first ever", "verified", "ONDC-integrated".

**Spoken numbers to avoid** (stale from earlier builds or not on screen): "five options" / "three options" (it's 2), "₹2,958", "₹958", "₹328", "93 min", "₹788–2,137", "33 min faster", "saved ₹308", "₹290", "75 min", "₹650 more", "₹602 more", "₹930", "₹588", "₹1,800", "saved ₹420", "saved ₹210", "₹2,979", "₹3,189", "₹2,925", "₹4,374", "₹935", "₹217 each", "₹147–485 each", "62%", "54%", "4.1 kg", "two women", "123 tests", "148 tests", "9:40 pm".

**Recording-mode note:** the numbers above are from localhost, offline mode. Before recording, either (a) **warm the routing cache** (`pnpm dlx tsx src/lib/geo/warmCache.ts` on a laptop with network, commit `data/cache/osrm/bengaluru.json`, redeploy), so Plan, Move and Match agree on prod, or (b) record with **`DEMO_MODE=true`** and say "offline demo mode". Then re-capture every number on prod in that same mode and update this table. **Never mix localhost and prod numbers** in one take: on prod with live OSRM, Move's distances (and so its fares) can differ from the Plan row until the cache is warmed.

Production notes: keep a second take in the other mode as backup; upload as unlisted (host requirement **UNVERIFIED**) and test the link logged-out.

---

## 3. Deck outline (~10 slides, official Rack It Up template)

> The **10-slide maximum is UNVERIFIED** — it was not found in any source. Use the **official template** (required) and aim for ≈10 slides as discipline. Export to PDF.

| # | Slide | Content |
|---|---|---|
| 1 | Title | SmartJourney AI — Plan → Move → Match; one-line pitch; theme: AI for Everyday India; team; live URL + QR |
| 2 | Problem | Priya persona + 3 stats max: 428.55 crore domestic tourist visits in 2025 (footnote: visits, not people; Kumbh-inflated) · 98% of internet users access Indic content · 1.4 km average access distance to public transport |
| 3 | What exists | Fair table: Myra / TARA / Google Maps + Gemini & Ask Maps / Namma Transit / Tourlina–YokeTrip vs columns: intra-city mode comparison · explains why · budget recompute · CO2 · same-leg cost split · Hinglish. Credit incumbents where due. Hands-on screenshots. "We found no Indian app that…" |
| 4 | Solution | One journey across three modules; shared trip context (budget, time, safety preference, language) |
| 5 | Demo | Screenshots/GIF of steps 1–5 (fallback if live demo fails) |
| 6 | The "explain-why" engine | Scoring formula (weighted cost, time, traffic, CO2, walking, time-of-day safety) + LLM explanation grounded in those numbers + validator |
| 7 | Safety-by-design | Opt-in same-gender filter, 18+, first name + college only, masked connect, public pickup points, share trip, report/block; KYC/DigiLocker/college-email OTP = roadmap. Never "safe"/"verified" |
| 8 | Architecture & data honesty | Diagram; table of **live vs estimated vs mocked** (Move and Plan: real road routes from the committed OSRM cache, straight-line only as a last fallback; auto tariff official, metro/bus/cab estimated, profiles fictional, traffic = calibrated heuristic) |
| 9 | Impact | ₹ saved per trip vs all-cab, CO2 avoided, languages; Everyday-India fit |
| 10 | Roadmap & ask | ONDC-ready ticketing (not "integrated"), one-college pilot, Delhi + more cities, voice, verified sign-in |

---

## 4. Live-demo safeguards (Demo Day, Sun 20 Dec, online)

- [ ] Demo from the **production URL**; second tab already open on each hero screen.
- [ ] `DEMO_MODE` ready (env toggle redeploy rehearsed, or fixtures already matching hero prompts) — hero prompts answer in < 1 s.
- [ ] `/api/health` checked 30 min and 5 min before; paid LLM credit topped up.
- [ ] Prompts pasted from a text file, not typed live.
- [ ] "Depart at 22:00" pre-set; women-only toggle state known.
- [ ] Backup 1: local `pnpm dev` on the same laptop. Backup 2: the submitted video, cued. Backup 3: slide 5 screenshots.
- [ ] Screen-share tested in the call tool on the 19 Dec tech check; notifications off; browser zoom 125%.
- [ ] One presenter talks, one drives; rehearsed to ≤ allotted time minus 30 s.
- [ ] Prepared answers: "How is this different from Google Maps / Ask Maps?" · "Are the fares real?" (official tariffs, labelled estimates, sources) · "What if the LLM is down?" (show offline badge) · "Is the matcher safe?" (safety-by-design, not a guarantee)
- [ ] Don't volunteer unresolved problems.

---

## 5. Unstop submission checklist (target **Sun 13 Dec, 17:00 IST**; official deadline 18:00, grace unconfirmed)

- [ ] **Project name:** SmartJourney AI
- [ ] **Theme:** AI for Everyday India (exactly one)
- [ ] **Live deployed link** — production URL, tested logged-out on phone + laptop; `/api/health` ok
- [ ] **Public code repository** — visibility set to public; README has getting started, live/estimated/mocked table, attributions
- [ ] **Demo video ≤ 3:00** — link plays logged-out / incognito
- [ ] **Presentation (PPT or PDF) on the official Rack It Up template**
- [ ] `main` frozen; tag `submission-2026-12-13` pushed
- [ ] Submission confirmation screenshotted and shared in team chat
- [ ] Calendar reminders: 16 Dec 10:00 (shortlist), 17 Dec 22:00 (semi-final resubmission), 18 Dec 20:00 (finalists), 19 Dec (tech check), 20 Dec (Demo Day)

### Semi-final resubmission (by Thu 17 Dec, 22:00 IST; aim 20:00)
- [ ] Updated live link · repo · video · deck (official template)
- [ ] **Short change note** — e.g. "Added Delhi; voice output; fixes from panel feedback"
