# SmartJourney AI — Demo, Video & Pitch

Judging: **30% working deployed demo · 25% impact · 25% technical depth · 20% presentation** (official site + HackerMate). Half the score is the live link plus the story — one sharp journey beats three half-apps.

**Positioning line:** *SmartJourney AI — the neutral, budget-first co-pilot for India's students and solo travellers. It tells you the cheapest-safest way to get there, explains why, and finds someone to split it with — in Hinglish.*

**Comparison line (rehearse it):** *"Myra and TARA sell you trips. Maps shows you routes. We decide, explain, and split."*

---

## 1. The Priya story (hero journey)

*Priya, 20, a student from Indore, lands at Bengaluru airport at **9:40 pm** with **₹3,000** for two days.*

| Step | What she does | What the app shows | Module | "Why it matters" line |
|---|---|---|---|---|
| 1 | Types *"Kal Bangalore ghoomna hai, budget 3000, raat ko safe travel chahiye"* ("Want to explore Bangalore tomorrow, budget 3000, need safe travel at night") | Parsed constraints chips (city, 2 days, ₹3,000, night-safety on) → 2-day plan; totals computed in code | **Plan** | "The AI understands her; the numbers come from code." |
| 2 | Taps leg **Airport → Indiranagar hostel** | Ranked metro / airport bus / auto / cab / walk with ₹ (range for cab), minutes, "est. traffic", CO2 g, and a reason, e.g. *"Airport bus + 600 m auto: ₹290, 75 min; cab is 25 min faster but ₹650 more; after 10 pm we skip the 900 m walk"* (illustrative — the live numbers come from the scorer) | **Move** | "A neutral referee with a reason." |
| 3 | Drags budget **₹3,000 → ₹1,800** | Legs swap live; diff banner, e.g. *"swapped cab → metro on day 2, saved ₹420"* | Plan × Move | "Budget-*reactive*, not just budget-aware." |
| 4 | Opens **Split the ride** (women-only on) | Two women students on the same leg within 20 min; night cab becomes a per-head fare (e.g. ₹650 → ~₹217 each) cheaper than the bus combo; masked connect, share-trip, report/block | **Match** | "Split the ride, not your safety." |
| 5 | Finishes trip | CO2 badge vs all-cab baseline (e.g. "−4.1 kg CO2, 62% less" — illustrative) | All | "Good for her wallet and the city." |

Demo setup: set "depart at 22:00" in the UI so the night behaviour shows even during a daytime demo. Profiles are labelled **Demo data — fictional**.

---

## 2. Timed 3-minute video script (≤ 3:00 hard limit)

Rules: product on screen within seconds, **no logo intro**; voiceover explains *why*, not *what*; no terminal/code; captions on; 1080p screen capture; target **2:50**.

| Time | Visual | Voiceover (draft) |
|---|---|---|
| 0:00–0:20 | Priya at the airport (simple title card over the app), one stat on screen: "Avg. walk to public transport: 1.4 km" (CEEW) or "98% of internet users use Indic-language content" | "Priya just landed in Bengaluru at 9:40 pm with ₹3,000 for two days. Metro, bus, auto or cab? Every app shows its own options. None tells her which is cheapest *and* safe at night — or why." |
| 0:20–0:35 | Flow diagram: **Plan → Move → Match** around one shared trip context | "SmartJourney AI is a neutral referee for everyday travel: it plans, compares every mode, explains its pick, and finds someone on your leg to split with." |
| 0:35–1:00 | Step 1: Hinglish prompt → constraints chips → 2-day plan | "She types in Hinglish. The AI only turns that into structured constraints; every rupee in this plan is computed by our code from published tariffs." |
| 1:00–1:30 | Step 2: comparison card, hover the "est." badge and sources tooltip | "Airport to her hostel: five options ranked by cost, time, estimated traffic and CO2. The reason is generated only from the scorer's numbers — and after 10 pm, it avoids long walks." |
| 1:30–1:50 | Step 3: budget slider → diff | "Tighter budget? Drag it. Legs re-optimise instantly and it shows exactly what changed and what she saved." |
| 1:50–2:15 | Step 4: matcher, women-only toggle, split, safety buttons | "Two students are on the same leg within 20 minutes. Split three ways, the night cab now costs less per head than the bus. First names only, masked connect, public pickup points." |
| 2:15–2:40 | Architecture slide: LLM parses + explains · deterministic scorer · seeded official tariffs · OSRM / Open-Meteo · fallbacks; (if GO) Adaption eval number | "Under the hood: the LLM never does arithmetic. A tested TypeScript scorer owns every number; estimates are labelled. [Our Adaption-built Hinglish eval set lifted parser accuracy from X to Y.]" |
| 2:40–3:00 | CO2 badge → "Myra/TARA sell trips · Maps routes · we decide & explain" → roadmap → team | "Saved money, saved CO2, in her language. Next: ONDC-ready ticketing, a one-college pilot, more cities. SmartJourney AI — Plan, Move, Match." |

Production notes: start recording Sun 10:00 at the latest (editing always takes longer); record on prod with DEMO_MODE **off** first, keep a DEMO_MODE take as backup; upload as unlisted (host requirement **UNVERIFIED**) and test the link logged-out.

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
| 8 | Architecture & data honesty | Diagram; table of **live vs estimated vs mocked** (OSRM live/cached, tariffs official, cab band estimated, profiles fictional, traffic = calibrated heuristic) |
| 9 | Impact | ₹ saved per trip vs all-cab, CO2 avoided, languages; Everyday-India fit; (if GO) Adaption eval gain with run IDs |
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
- [ ] Prepared answers: "How is this different from Google Maps / Ask Maps?" · "Are the fares real?" (official tariffs, labelled estimates, sources) · "What if the LLM is down?" (show offline badge) · "Is the matcher safe?" (safety-by-design, not a guarantee) · "What did Adaption change?"
- [ ] Don't volunteer unresolved problems.

---

## 5. Unstop submission checklist (target **Sun 13 Dec, 17:00 IST**; official deadline 18:00, grace unconfirmed)

- [ ] **Project name:** SmartJourney AI
- [ ] **Theme:** AI for Everyday India (exactly one)
- [ ] **Live deployed link** — production URL, tested logged-out on phone + laptop; `/api/health` ok
- [ ] **Public code repository** — visibility set to public; README has getting started, live/estimated/mocked table, attributions
- [ ] **Demo video ≤ 3:00** — link plays logged-out / incognito
- [ ] **Presentation (PPT or PDF) on the official Rack It Up template**
- [ ] (If Adaption) Adaption usage described in README + deck; run IDs; scripts committed in `scripts/adaption/`
- [ ] (If OxCode internship) commits made via the OxCode agent as required
- [ ] `main` frozen; tag `submission-2026-12-13` pushed
- [ ] Submission confirmation screenshotted and shared in team chat
- [ ] Calendar reminders: 16 Dec 10:00 (shortlist), 17 Dec 22:00 (semi-final resubmission), 18 Dec 20:00 (finalists), 19 Dec (tech check), 20 Dec (Demo Day)

### Semi-final resubmission (by Thu 17 Dec, 22:00 IST; aim 20:00)
- [ ] Updated live link · repo · video · deck (official template)
- [ ] **Short change note** — e.g. "Added Delhi; Adaption fine-tuned parser (+X pts); voice output; fixes from panel feedback"
