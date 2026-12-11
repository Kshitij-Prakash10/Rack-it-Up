# SmartJourney AI: Competitive Landscape and Winning-Pitch Strategy (India, as of Dec 2026)

Method note: Research used web search result snippets plus attempted page fetches. Fetches to blog.google, yourstory.com, mospi.gov.in, blog.jetbrains.com and dev.to failed because those hosts are blocked by this session's network settings. Facts below therefore rest mostly on search-result summaries of the cited pages; anything critical for slides should be opened and re-checked by the team before quoting.

## 1. Existing AI trip planners: what they do and don't do for India (2025-2026)

### Takeaway
AI trip planning for India is now a crowded space dominated by large, well-funded players. MakeMyTrip Myra (Aug 2025, Hindi and English, budget-aware with Gemini and Google Maps data), ixigo TARA (May 2026, Hindi, English and Hinglish, voice-first, agentic booking) and Gemini in Google Maps (Nov 2025, 9 Indian languages) all exist. A hackathon team cannot win on "AI itinerary in Hindi" alone. All of these are booking-funnel products (flights, hotels, trains). None was found that does within-city, mode-by-mode cost, time and CO2 reasoning or companion matching.

### Cited Findings
- MakeMyTrip upgraded its AI agent Myra into a GenAI trip planner in August 2025. It works by voice and text, launched in beta in English and Hindi with more Indian languages planned, and is built on specialised agents for flights, accommodation, holidays, ground transport, visas and forex. — [BusinessWire](https://www.businesswire.com/news/home/20250806170695/en/MakeMyTrip-Launches-Multilingual-GenAI-Trip-Planning-Assistant-Making-Travel-Booking-Conversational-and-Inclusive/); [Analytics India Mag](https://analyticsindiamag.com/ai-news-updates/makemytrip-launches-myra-multilingual-ai-agent-for-travel-bookings); [Skift](https://skift.com/2025/08/11/makemytrips-new-ai-bet-plus-air-india-suspends-washington-dc-service/)
- MakeMyTrip pitched Myra at users who previously could not book because they were uncomfortable with English. — [India TV News](https://www.indiatvnews.com/technology/news/makemytrip-s-multilingual-ai-travel-assistant-launched-with-voice-assistant-and-more-2025-08-11-1003004)
- In Oct 2025 a MakeMyTrip and Google Cloud partnership added multimodal input (text, audio, images, video). It also lets users plan an entire trip within constraints such as budget, using Google Maps place data. — [Google Cloud Press Corner](https://www.googlecloudpresscorner.com/2025-10-08-MakeMyTrip-and-Google-Cloud-Partner-to-Deliver-Faster%2C-Simpler-Planning-and-Booking-for-Millions-of-Travellers); [Business Today](https://www.businesstoday.in/technology/news/story/revolutionising-travel-planning-ai-is-now-bringing-tailored-experiences-to-your-fingertips-heres-how-497370-2025-10-08)
- ixigo relaunched as an "AI-native" app on May 14, 2026 (ixigo NEXT event), with TARA as the main multimodal assistant (voice, text, taps). TARA does planning, booking and management in English, Hindi and Hinglish, personalises from past bookings, and adds a post-booking "Trip Mode" (boarding passes, gate and terminal, baggage, alerts). — [Entrepreneur India](https://india.entrepreneur.com/business-news/ixigo-launches-ai-native-app-with-multimodal-assistant-tara); [PhocusWire](https://www.phocuswire.com/news/technology/ixigo-launches-travel-app-conversational-booking-agentic-ai); [NewsBytes](https://www.newsbytesapp.com/news/science/ixigo-launches-ai-native-app-with-trip-mode-and-tara-assistant/tldr); [Inc42](https://inc42.com/?p=558740)
- ixigo separately markets "PLAN by ixigo" as an AI trip planner. — [ixigo AI](https://ai.ixigo.com)
- Skift (May 2026) framed India as "where the voice-first travel app gets built." — [Skift](https://skift.com/2026/05/24/india-is-where-the-voice-first-travel-app-gets-built/)
- Google brought a hands-free, conversational Gemini assistant to Google Maps in India (Nov 2025), launching in nine Indian languages. The same rollout added metro ticket booking in Delhi, Bengaluru, Kochi and Chennai (Mumbai "coming soon"), with tickets saved to Google Wallet, plus safety alerts built with government authorities. — [TechCrunch](https://www.techcrunch.com/2025/11/06/google-maps-upgrades-navigation-in-india-with-gemini-safety-alerts/); [Google India Blog](https://blog.google/intl/en-in/products/explore-communicate/google-maps-in-india-supercharged-with-gemini-and-new-india-first-features/); [Digit](https://www.digit.in/news/apps/google-maps-gets-new-features-in-india-conversational-driving-experience-proactive-traffic-alerts-and-more.html)
- A Google India blog post (Aug 6, 2026) says "Ask Maps" is getting Hindi support, real-time transit information (a transit widget for bus, metro and train schedules and delays) and "Personal Intelligence." — [Google India Blog: Ask Maps](https://blog.google/intl/en-in/products/ask-maps-gets-more-helpful-in-india/)
- Mindtrip is a chat-based planner with an interactive map and an auto-updating itinerary. In-chat flight booking went live in May 2026 via Sabre and PayPal. Layla bundles flights, hotels and activities, with a premium tier around $49/yr. Wanderlog is a collaborative organizer (Pro around $40/yr). These are global tools, and no review was found that tests India-specific quality (rupee pricing, UPI, local transit). — [Jotform review](https://www.jotform.com/ai/best-ai-trip-planner/); [Analytics Insight](https://www.analyticsinsight.net/artificial-intelligence/best-ai-travel-planners-in-2026-features-prices-and-what-they-offer); [Layla tier list (vendor-hosted)](https://layla.ai/it/blog/news-and-tips/ai-trip-planners-tier-list); [Trustpilot Layla](https://www.trustpilot.com/review/layla.ai?page=2)
- MakeMyTrip is reported to be partnering with OpenAI and planning a Mastercard feature launching first in India later in 2026. This comes from a secondary roundup and was not verified. — [Analytics Insight](https://www.analyticsinsight.net/artificial-intelligence/best-ai-travel-planners-in-2026-features-prices-and-what-they-offer)

### Inferences
- "AI trip planner + Hindi/voice" is table stakes in Indian travel by 2026, because MakeMyTrip, ixigo and Google all ship it. Judges who follow tech news will ask "how is this different from Myra/TARA?" The team needs a one-line answer ready: *"They sell you the flight and hotel. We plan the ₹40 vs ₹180 decisions you make 6 times a day once you land, and find you someone to split them with."*
- The incumbents are booking funnels and are monetised on intercity inventory. Their incentive is to upsell, not to tell a student "walk 900 m and take the metro, save ₹150." The neutral, budget-first, intra-city angle is the credible gap.
- Do not compete on itinerary quality. Keep the itinerary module thin and use it as the input that drives the transport comparison and companion matching.

### Gaps
- Could not confirm whether Myra has left beta or added more languages by Dec 2026.
- No hands-on test of whether Gemini in Maps / Ask Maps will now answer "cheapest vs fastest vs greenest across metro + auto" conversationally. That is the single biggest competitive risk and the team should test it live before the pitch.
- TripAdvisor AI and Google Gemini standalone "trip planning" India specifics were not researched (budget limit).

## 2. Multi-modal / transit apps in India: does anyone compare cost + time + traffic + CO2 and recommend with a reason?

### Takeaway
No. Multimodal routing and ticketing are converging fast, through ONDC metro and bus ticketing in 25+ cities, Namma Yatri's Namma Transit, Tummoc, Mappls multimodal routes and Google Maps metro tickets. But no Indian app was found that puts metro, bus, auto, cab and walk side by side with rupee cost, time, live traffic and CO2 together and gives a natural-language "why this one for you" recommendation. That explainable, cross-operator comparison is the clearest gap.

### Cited Findings
- ONDC reports 30+ buyer apps carrying public-transport ticketing and 25+ cities integrated across metro and bus. It says journey planning is enabled across mobility apps and WhatsApp. — [ONDC public transport](https://ondc.org/pages/public-transport.html)
- Uber added Delhi Metro ticketing via ONDC alongside Moto, Auto, Car and Bus. — [Uber Newsroom](https://www.uber.com/en-IN/newsroom/now-buy-metro-tickets-on-uber-powered-by-ondc-b2b-logistics-next); [Entrepreneur India](https://india.entrepreneur.com/news-and-trends/uber-integrates-delhi-metro-ticketing-via-ondc/491827)
- Chennai Metro went live on ONDC through Rapido, Namma Yatri and redBus. Kochi Metro is on ONDC via Yatri, Paytm, Rapido and redBus. DTC bus QR ticketing is also live on ONDC. — [Inc42 Chennai](https://inc42.com/buzz/ondc-expands-mobility-offering-forays-into-mass-transit-segment-via-chennai-metro); [Inc42 Kochi](https://inc42.com/buzz/now-kochi-metro-rail-joins-ondc-network-to-fuel-mobility-experience); [CXOToday DTC](https://cxotoday.com/media-coverage/digital-qr-ticketing-for-dtc-buses-now-live-on-the-ondc-network/)
- Cityflo integrated Mumbai and Delhi metro QR ticket booking via ONDC. — [Free Press Journal](https://www.freepressjournal.in/mumbai/cityflo-integrates-mumbai-and-delhi-metro-qr-ticket-booking-into-its-app-through-ondc)
- Namma Yatri launched "Namma Transit" in Bengaluru (July 2025). It integrates metro, auto and cab into one journey planner on ONDC with real-time updates, with BMTC bus integration planned. Tummoc launched similar MaaS features using Bengaluru open data. — [SiliconIndia](https://www.siliconindia.com/news/startups/namma-yatri-rolls-out-multimodal-transit-assistant-for-bengaluru-nid-237107-cid-19.html); [The South First](https://thesouthfirst.com/karnataka/tummoc-and-namma-yatri-integrate-metro-bus-and-auto-in-new-mobility-app-features/); [YourStory](https://yourstory.com/2025/07/namma-yatri-launches-namma-transit-public-commute-mobility-bengaluru); [Goodreturns](https://www.goodreturns.in/news/bengaluru-gets-its-first-end-to-end-public-transit-apps-tummoc-and-namma-yatri-launch-maas-features-1442081.html)
- Namma Yatri says it uses consistent, government-mandated fares. — [Google Maps Platform: Namma Yatri](https://mapsplatform.google.com/intl/es-419_mx/resources/blog/namma-yatri-building-a-multi-modal-ride-hailing-platform-with-google-maps-platform/)
- MapmyIndia's Mappls added multimodal public-transport routing (metro, rail, bus) in Dec 2025. — [Business Standard](https://www.business-standard.com/companies/news/mapmyindia-adds-metro-rail-bus-routing-to-mappls-app-125123000585_1.html); [Autocar Pro](https://www.autocarpro.in/news/mapmyindia-adds-multimodal-public-transport-routes-to-mappls-app-130348)
- Chalo focuses on buses: live bus tracking, mobile passes and the Chalo Card. Moovit covers transit in about 2,800 cities globally (Intel-owned since 2020). — [CB Insights](https://www.cbinsights.com/compare/chalocom-vs-moovit); [TomTom on Chalo](https://www.tomtom.com/newsroom/partner-stories/how-chalo-redefined-bus-travel-in-india)
- Rapido offers bike, auto and cab taxis in about 100 Indian cities. — [Google Cloud: Rapido](https://cloud.google.com/customers/rapido)
- Google Maps showed Ola/Uber cab ETAs and fares in Maps back in 2016 (cabs only). No 2026 source was found for a Maps fare comparison spanning auto, bike-taxi and cab. — [Business Standard 2016](https://www.business-standard.com/article/companies/google-integrates-ola-uber-services-right-into-maps-116031600746_1.html)
- None of the above sources mention per-trip CO2 figures shown to users. Namma Yatri cites reducing emissions as an aim but no measured numbers were found. — [SiliconIndia](https://www.siliconindia.com/news/startups/namma-yatri-rolls-out-multimodal-transit-assistant-for-bengaluru-nid-237107-cid-19.html)
- **Emission factors usable for a CO2 badge (cite on slide):**
  - India GHG Program (2015 v1.0 consultation paper): bus about 0.0152 kg CO2/passenger-km (intracity), CNG three-wheeler about 0.108 kg CO2/vehicle-km, plus per-km factors for two-wheelers and cars. — [India GHG Program Road Transport paper](https://indiaghgp.org/sites/default/files/Road%20Transport%20Technical%20Paper.pdf)
  - Indian Railways about 0.0079 kg CO2/passenger-km. The paper excludes metro/MRTS. — [India GHG Program Rail paper](https://indiaghgp.org/sites/default/files/Rail%20Transport%20Emission.pdf)
  - A Mumbai life-cycle study gives about 17 g CO2-eq/pkm for public bus, about 78 g for auto-rickshaw and about 85 g for taxi. — [Springer, Clean Tech & Env Policy](https://link.springer.com/doi/10.1007/s10098-018-01661-1)
  - The ITF/OECD India LCA finds metro has the lowest operating emissions among the modes studied. — [ITF-OECD](https://www.itf-oecd.org/sites/default/files/docs/life-cycle-assessment-passenger-transport-india.pdf)
  - TERI's Delhi per-passenger method computes metro from grid emission factor divided by passenger-km. — [TERI](https://teriin.org/sites/default/transport/Per_passenger_emission_in_Delhi_Different_Modes.pdf)

### Inferences
- Routing and ticketing are being commoditised by ONDC and Google, so the team should **not** try to build routing or ticketing. Instead, consume routes and times (Google Maps or OSRM), use published fare formulas (metro fare slabs, state-notified auto meter rates, a cab estimate band), and add the decision layer on top: score, rank and explain.
- The defensible claim is: *"Every app shows you its own modes. SmartJourney is the neutral referee across all of them, and it tells you why."* Saying "neutral" matters, because each operator app (Uber, Rapido, Namma Yatri) has an incentive to push its own inventory.
- Use one consistent basis for CO2 (g per passenger-km with stated occupancy assumptions) and footnote the sources on the slide. Judges reward honesty about estimates.
- Say "Built ONDC-ready" (a future integration point) rather than claiming ONDC integration, unless the team actually calls the ONDC sandbox.

### Gaps
- Could not verify whether Namma Transit or Tummoc display a fare comparison across auto vs metro or give a recommendation reason. Fetching YourStory was blocked. The team should install Namma Yatri and Tummoc and screenshot them for a "what exists" slide.
- No 2025-2026 India-specific metro gCO2/pkm figure was located in a primary source in the time available.

## 3. Travel-companion / co-traveler matching: safety handling and relevance

### Takeaway
Many small travel-buddy apps exist (Tourlina globally; YokeTrip, SyncTrip, Pathyk, Travel Buddy, Tolo India, Hopsiko in India), and nearly all lean on "verified profiles" as their safety story. Verification is mostly self-described and is not the same as safety. A hackathon version should be scoped narrowly. It should match on the same route and time window for cost-splitting rather than act as a social network. It should be women-only-by-choice, use in-app chat only with no phone numbers shared, show a share-live-trip link, and use college email or DigiLocker-style verification presented as a mock, not a claim.

### Cited Findings
- Tourlina is women-only, says "our team checks each and every new user" and "only verified users can chat." Premium and email verification is an in-app purchase (about $13.99). Its listing allows use for buddies, friends or dating. — [App Store: Tourlina](https://apps.apple.com/us/app/tourlina/id1017254933); [Essence](https://essence.com/lifestyle/tech/the-upgrade-4-apps-for-women-who-travel-solo); [The Points Guy](https://thepointsguy.com/guide/best-apps-for-solo-women-travelers)
- Outlook Traveller says Tourlina uses a "proprietary identity verification algorithm," but the method is undisclosed. — [Outlook Traveller](https://www.outlooktraveller.com/celebrating-people/travelling-solo-as-a-woman-find-a-travel-buddy-on-these-apps)
- JustUseApp's automated analysis of about 208 Tourlina reviews gives a 35.8/100 safety score ("use with caution"). This is a weak signal. — [JustUseApp](https://justuseapp.com/en/app/1017254933/tourlina-female-travel-buddy/reviews)
- India-focused apps:
  - YokeTrip (travel partners, guides and homestays; targets students and backpackers; KYC-verified profiles). — [YourStory company page](https://yourstory.com/companies/yoketrip)
  - SyncTrip ("100% verified" profiles; connect with trip members from your home city). — [App Store](https://apps.apple.com/in/app/id6761762665); [Peerlist](https://peerlist.io/synctrip/project/synctrip--finding-you-travel-buddies)
  - Pathyk ("India's first solo travel companion," buddy finder and verified guides). — [App Store](https://apps.apple.com/us/app/id6756487832)
  - Travel Buddy (filters by age, gender and dates). — [App Store](https://apps.apple.com/us/app/-/id1336926442)
  - Tolo India (verified local buddies). — [App Store](https://apps.apple.com/in/app/tolo-india/id6753705080)
  - Hopsiko (matching by city and interests). — [App Store](https://apps.apple.com/in/app/id6765733223)
- Nomarg requires a live selfie check and offers a safety map and scam alerts. — [Google Play](https://play.google.com/store/apps/details?id=com.nomarg.app)
- A Product Hunt maker warned that "just because someone can be verified doesn't mean that they're not a creep." — [Product Hunt](https://www.producthunt.com/p/solosplit)
- A student Devpost project, "Paryatan," already proposes verification badges, behaviour reporting and trust scores for Indian solo travellers. Judges may have seen similar ideas. — [Devpost: Paryatan](https://devpost.com/software/paryatan)
- Demand signals:
  - IntrCity SmartBus data shows solo women bus travellers up 135% from 2023 to 2025 (about 90,700 to about 2.13 lakh), skewing 18-35. — [Outlook Traveller](https://www.outlooktraveller.com/News/solo-confident-and-on-the-move-new-data-reveals-how-indian-women-are-redefining-travel); [Curly Tales](https://curlytales.com/india/travel/india-sees-rise-in-solo-women-travellers-since-says-report/)
  - Zostel recorded 92,000+ solo female bookings in 2025, with 28.8% returning for multiple stays. — [Curly Tales](https://curlytales.com/india/trending/solo-female-travel-surges-in-with-bookings-goa-jaipur-gokarna-top-picks/)
  - At Delhi Airport, the women's share of passengers rose from 20.5% (2023) to 23.3% (2025), and solo travel among all passengers rose from 72.7% (2024) to 82.3% (2025). — [Outlook Traveller](https://www.outlooktraveller.com/News/are-more-women-flying-alone-at-night-what-delhi-airports-data-reveals-about-indias-new-traveller)

### Inferences
- The buddy-finder category is fragmented, low-trust and mostly social or discovery-oriented. Building "another Tinder for travel" will look derivative. Reframe it as **"split the ride, not your safety"**: match people on the *same leg* (for example, station to hostel at 11 pm, or airport to campus) so a cab or auto becomes cheaper per head than going solo. This ties the companion feature directly to the cost engine, so it stops being a bolted-on third app.
- Put the safety design on one slide:
  - Opt-in same-gender filter
  - College-email or OTP verification, with Aadhaar/DigiLocker shown as "planned," not built
  - Masked in-app chat
  - Meet only at public pickup points
  - One-tap "share live trip" to a trusted contact
  - Post-trip rating and report
  - Prefer the "safer" mode at night and explain why
- Never claim "safe" or "verified" as an outcome. Say "safety-by-design features."

### Gaps
- No independent audit of any Indian buddy app's verification was found.
- No reliable India-wide statistic on student travellers was found. Only operator data (IntrCity, Zostel) is available.

## 4. Data points for the problem statement

### Takeaway
There are strong, citable numbers on tourism scale, the language/voice need and walking/last-mile reality. There are weaker numbers on students as a segment. Use 3-4 numbers maximum on the problem slide.

### Cited Findings
- Domestic tourist visits in 2025 were about 428.55 crore (about 4.29 billion), versus 2.53 crore foreign tourist visits. The Ministry annual report gives a lower provisional figure (4,132.8 million). Visits are not unique people. — [Annual Tourism Snapshot 2025 (MoT)](https://tourism.gov.in/sites/default/files/2026-06/Annual%20Tourism%20Snapshot%202025.pdf); [MoT Annual Report 2025-26](https://tourism.gov.in/sites/default/files/2026-02/Ministry%20of%20Tourism%20Annual%20Report_2025-26_english_0.pdf); [MoT data dashboard](https://data.tourism.gov.in/dashboard); [Policy Edge analysis](https://www.policyedge.in/p/domestic-tourism-surges-in-2025-but-foreign-arrivals-and-earnings-fall)
- Domestic visits rose about 45.5% over 2024, inflated by Maha Kumbh: UP had about 155.74 crore visits in 2025, and other sources say 137 crore, so the figures conflict. — [Policy Edge](https://www.policyedge.in/p/domestic-tourism-surges-in-2025-but-foreign-arrivals-and-earnings-fall); [Free Press Journal](https://www.freepressjournal.in/amp/uttar-pradesh/uttar-pradesh-tops-domestic-tourism-rankings-in-2025-with-137-crore-visitors-ranks-fourth-in-foreign-arrivals)
- Language and voice findings from the IAMAI-Kantar Internet in India 2024 report (released Jan 2025):
  - 886 million active internet users, 55% rural
  - 98% (870M) access content in Indic languages
  - 57% of users prefer Indian languages
  - 1 in 5 uses voice commands

  A 2025 Kantar estimate is about 958M users. — [Business Standard](https://business-standard.com/india-news/india-s-internet-users-to-exceed-900-mn-in-2025-driven-by-indic-languages-125011600835_1.html); [Deccan Herald](https://www.deccanherald.com/india/internet-users-in-india-set-to-cross-900-mn-in-2025-fuelled-by-surge-in-indic-language-adoption-3358307); [Entrepreneur India](https://india.entrepreneur.com/news-and-trends/internet-users-in-india-set-to-cross-900-mn-led-by-indic/485634)
- Census 2011 commute data:
  - Over a fifth of non-agricultural workers walk to work, and about one-third of those who commute do so on foot.
  - Walking is the most common commute mode even in megacities.
  - Over half travel less than 5 km.
  - Buses dominate trips over 10 km.

  — [Down To Earth](https://www.downtoearth.org.in/air/how-india-moves-23-prefer-to-walk-to-work-buses-for-long-distances); [Down To Earth state-by-state](https://www.downtoearth.org.in/air/how-india-moves-foot-bus-or-bicycle-a-state-by-state-story-of-how-indians-go-to-work)
- Last mile: a CEEW survey found the average access distance to public transport is 1.4 km, mostly walked. — [CEEW](https://www.ceew.in/node/3484)
- The first National Household Travel Survey (MoSPI, 2025-26) found 37% of students walk to their institution and 29.5% take buses. — [Deccan Chronicle](https://www.deccanchronicle.com/amp/southern-states/telangana/walk-still-leads-indias-school-commute-survey-1995296); [MoSPI NHTS factsheet](https://www.mospi.gov.in/uploads/publications_reports/publications_reports1791198151034_8d52ad0c-75ba-4040-a445-32c2ca98958e_Factsheet_-_NHTS.pdf)
- Solo or women travel growth (see section 3): +135% solo women bus travellers 2023-25 (IntrCity), and 92k+ Zostel solo female bookings in 2025.

### Inferences
- Suggested problem-slide trio: **"4.29 billion domestic trips in 2025 · 98% of internet users consume Indic-language content · the average Indian walks 1.4 km just to reach public transport. Yet no app tells a student the cheapest, safest way across a new city, in their language, and with whom."**
- Footnote that the 428.55 crore figure counts visits (not people) and is Kumbh-inflated. A judge who knows this will respect the caveat.

### Gaps
- MoHUA urban transport data (metro ridership totals, city bus fleet gaps) was not retrieved within budget.
- The NHTS factsheet could not be opened (host blocked), so adult work-trip mode shares from NHTS are missing.
- No reliable share of students among domestic travellers was found.

## 5. Hackathon judging best practices, failure modes, demo video and deck structure

### Takeaway
Judges reward a working demo of one sharp flow, clear fit to the theme, and visible impact, more than breadth or code quality. Common failure modes are overrunning time, buzzwords and flashy visuals without substance, vague core idea, and a broken live demo with no backup. For a three-feature project, the biggest risk is looking like "three half-apps." Present one journey that passes through all three.

### Cited Findings
- Read the rubric first. Criteria are usually on the Devpost "Overview" tab and are often scored 1-5. Give every criterion attention, not just one. — [Medium: Tips to win on Devpost](https://medium.com/developer-circles-lusaka/tips-on-how-to-win-an-online-hackathon-on-devpost-c548027e0eae); [Agora](https://www.agora.io/en/blog/how-to-win-a-hackathon-before-it-even-starts/)
- "Nobody is reviewing your codebase. Clean architecture ... won't win you points if the demo doesn't work." — [dev.to: build winning projects](https://dev.to/immattdavison/how-to-build-winning-projects-at-hackathons-50fl)
- A live working demo "goes a long way." Start the video early because editing takes longer than expected. — [Microsoft archive blog](https://learn.microsoft.com/en-us/archive/blogs/matt-harrington/tips-for-winning-hackathons); [dev.to: Devpost submissions](https://dev.to/jacklynbiggin/how-to-make-your-devpost-submissions-not-suck-37i0)
- Hacks that don't fit the theme "probably won't win." — [Medium: Devpost tips](https://medium.com/developer-circles-lusaka/tips-on-how-to-win-an-online-hackathon-on-devpost-c548027e0eae)
- Suggested 3-minute structure: first 30 s covers team, problem and a one-line solution; about 0:30-2:00 is the demo; the end covers tech stack and the "hard part." — [AngelHack](https://angelhack.com/blog/10-tips-to-help-you-rock-your-next-hackathon-demo/)
- An alternative flow is Problem, Solution, Live Demo, Impact, Ask: "Cut everything else." Do not show code or the terminal during the demo, and record a backup video. — [Reskilll](https://blogs.reskilll.com/hackathon-demo-presentation-tips-pitch-3-minutes-win-2026/)
- For video, show the product immediately rather than a long intro. — [hackathon.com tips](https://tips.hackathon.com/article/creating-the-best-demo-video-for-a-hackathon-what-to-know)
- Common mistakes listed by the Colosseum workshop: exceeding the time limit, flashy visuals with little substance, over-relying on buzzwords, vague core idea and impact, and omitting team background. — [Colosseum](https://blog.colosseum.com/perfecting-your-hackathon-submission/)
- Don't volunteer unresolved problems during the pitch. — [Salesforce developer blog](https://developer.salesforce.com/blogs/2014/07/deliver-winning-pitch-hackathons)
- A JetBrains judge write-up (June 2026) exists but could not be fetched. — [JetBrains blog](https://blog.jetbrains.com/ai/2026/06/how-to-win-a-hackathon-notes-from-the-judging-table/)

### Inferences (opinionated plan)

**Positioning line:** *"SmartJourney AI: the neutral, budget-first co-pilot for India's students and solo travellers. It tells you the cheapest-safest way to get there, explains why, and finds someone to split it with, in Hinglish."* Avoid "unified intelligence layer" as a headline. If used, put it on the architecture slide with a concrete definition: "one shared trip context (budget, time, safety preference, language) that all three modules read and write." Never claim real-time traffic beyond what the routing API provides, and never claim live ONDC/Uber integration if the data is mocked. Label estimates as estimates ("~₹180 est.").

**Hero journey (one story through all 3 modules):** "Priya, 20, a student from Indore, lands in Bengaluru at 9:40 pm with ₹3,000 for a 2-day trip."
1. She types in Hinglish: *"Kal Bangalore ghoomna hai, budget 3000, raat ko safe travel chahiye"* ("Want to explore Bangalore tomorrow, budget 3000, need safe travel at night"). The app returns a 2-day itinerary within budget.
2. Tap the leg "Airport → hostel, Indiranagar." A comparison card ranks metro+walk, airport bus (Vayu Vajra), auto and cab, with columns for ₹, minutes, traffic level and CO2 g. The recommended option carries a natural-language reason, e.g. "Airport bus + 600 m auto: ₹290, 75 min. Cab is 25 min faster but ₹650 more. After 10 pm we avoid the 900 m walk segment."
3. **Wow moment 1:** drag the budget slider from ₹3,000 to ₹1,800. The itinerary and transport choices recompute live, with a diff ("swapped cab → metro on day 2, saved ₹420").
4. **Wow moment 2:** "2 verified students from your college/women-only filter are taking the same airport→Indiranagar leg within 20 min." Matching makes the cab ₹217/head, cheaper than the bus combo after 10 pm. Show the split, masked chat and the "share live trip" button.
5. End card: trip CO2 saved vs all-cab baseline (e.g. "−4.1 kg CO2, 62% less"), as a badge.

**3-minute video script:**
| Time | Content |
|---|---|
| 0:00-0:20 | Hook: Priya's problem in one sentence, plus 1 stat on screen (1.4 km last mile / 98% Indic). No logo intro. |
| 0:20-0:35 | One-line solution and the three pillars, shown as one flow diagram. |
| 0:35-2:15 | Live screen recording of the hero journey (steps 1-5 above). Voiceover explains *why*, not *what*. |
| 2:15-2:40 | How it works: shared trip context → LLM for parsing and explanations; deterministic scoring for cost, time and CO2 (so numbers are not hallucinated); data sources footnoted. |
| 2:40-3:00 | Impact plus what exists vs us (one line: "Myra/TARA sell trips; Maps routes; we decide and explain"), roadmap (ONDC tickets, more cities, DigiLocker), team. |

**10-slide deck:**
1. Title + one-line pitch
2. Problem (Priya persona + 3 stats)
3. Why existing tools fail. Use a 2x2 or table: MakeMyTrip Myra / ixigo TARA / Google Maps+Gemini / Namma Transit / Tourlina-YokeTrip against columns intra-city mode comparison, explains why, budget recompute, CO2, companion cost-split, Hinglish. Be fair: give incumbents credit where they have it.
4. Solution: one journey, three modules
5. Live demo (or GIF fallback)
6. The "explain why" engine: scoring formula (weighted cost, time, traffic, CO2, safety by time of day) plus an LLM explanation grounded in those numbers
7. Safety-by-design for companion matching
8. Architecture and data sources (honest: what's live API vs mocked vs estimated)
9. Impact: ₹ saved per trip, CO2 avoided, languages; plus "AI for Everyday India" fit
10. Roadmap and ask (ONDC buyer-app integration, pilot with one college, more languages)

**Build priorities for 48h (in order):**
- (a) Deterministic multi-mode scorer for one city (Bengaluru or Delhi), using real fare formulas and routing times. Use India GHG Program / LCA CO2 factors with stated occupancy.
- (b) LLM layer: Hinglish intent parsing into structured constraints, plus a grounded "why" explanation that cites the scorer's numbers.
- (c) Budget slider that recomputes and shows a diff.
- (d) Companion matching on the same leg ± time window, with cost split and safety toggles, using seeded demo users.
- (e) CO2 badge.
- (f) Thin itinerary generator.

Cut: real payments, real KYC, multiple cities, booking.

**Failure-mode guards:**
- Pre-cache the demo route responses and have an offline mode.
- Record a backup video.
- Keep the LLM out of arithmetic.
- Rehearse the "how is this different from Google Maps?" answer: Maps (even with the Ask Maps transit widget) shows routes. It does not weigh your rupee budget, time-of-day safety and CO2 together across operators, or find someone on your leg to split with.
- Before pitch day, actually test Gemini in Maps / Ask Maps with the same query and screenshot the result for slide 3.

### Gaps
- No official Devpost/MLH judging rubric was retrievable (fetches blocked). The guidance above is practitioner consensus. The team must read their specific hackathon's rubric and weightings.
- Whether the target hackathon allows pre-recorded vs live demos is unknown.

## 6. Sharp differentiators buildable in 48h

### Takeaway
The differentiators that are both novel against the incumbents above and feasible in 48h are:
1. Grounded "explain why" recommendations across all modes
2. Live budget-recompute with a visible diff
3. Same-leg companion matching that turns into a per-head cost split
4. A CO2 badge with cited factors
5. Hinglish/voice input

Items 1-3 carry the pitch. Items 4-5 are polish, because Hinglish is already shipped by ixigo TARA and Indic voice by Google Maps.

### Cited Findings
- Hinglish is already supported by ixigo TARA, so it is not unique on its own. — [NewsBytes](https://www.newsbytesapp.com/news/science/ixigo-launches-ai-native-app-with-trip-mode-and-tara-assistant/tldr)
- Budget-constrained planning is already claimed by MakeMyTrip Myra (Gemini). — [Business Today](https://www.businesstoday.in/technology/news/story/revolutionising-travel-planning-ai-is-now-bringing-tailored-experiences-to-your-fingertips-heres-how-497370-2025-10-08)
- No source found showing per-trip CO2 in Indian mobility apps, nor a cross-operator ranked comparison with reasons. See section 2 sources ([ONDC](https://ondc.org/pages/public-transport.html), [SiliconIndia on Namma Transit](https://www.siliconindia.com/news/startups/namma-yatri-rolls-out-multimodal-transit-assistant-for-bengaluru-nid-237107-cid-19.html), [Mappls](https://www.autocarpro.in/news/mapmyindia-adds-multimodal-public-transport-routes-to-mappls-app-130348)).
- Existing buddy apps match on destination, dates or interests (e.g. Hopsiko, Travel Buddy). None found matching on a specific transport leg for fare splitting. — [Hopsiko](https://apps.apple.com/in/app/id6765733223); [Travel Buddy](https://apps.apple.com/us/app/-/id1336926442)

### Inferences
- Present the budget slider as "budget-*reactive*," not just "budget-aware." The live recompute and diff at the *transport-leg* level is what Myra doesn't visibly do.
- Add a time-of-day safety weight (e.g. after 9 pm, penalise long walk segments and empty-route buses) and *say so in the explanation*. This uniquely links all three modules to the solo-women use case.
- Optional 48h extras if time allows:
  - "Explain like a local" tips (e.g. "autos here often ask for meter + ₹20 at night; Namma Yatri shows fixed fares")
  - WhatsApp-style share card of the plan
  - Regional-language TTS of the recommendation

### Gaps
- Not verified whether Namma Yatri, Tummoc or Google Ask Maps added any explanation or CO2 features after mid-2026. The team should hands-on check before claiming novelty, and phrase it as "we found no Indian app that…" rather than "first ever."
