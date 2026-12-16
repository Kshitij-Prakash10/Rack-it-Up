# How SmartJourney AI Works

SmartJourney AI is a neutral and budget-first travel assistant built for everyday journeys in India. While booking platforms focus on flights and hotels and map apps only display directions, SmartJourney AI helps travellers make the small, repeated daily decisions that matter most after arriving in a city: whether to take the metro, bus, auto-rickshaw, cab, or walk, how much it will realistically cost, how long it will take, how safe it is at night, and whether someone nearby is heading the same way to split the fare.

## The Core Rule

SmartJourney AI follows one strict design rule: deterministic code calculates every rupee, every minute, and every gram of carbon dioxide. Artificial intelligence is used only to understand a traveller's natural request and explain the final recommendation in clear, human-friendly language. Because the platform does not sell tickets or earn commissions from transport operators, its rankings remain neutral and transparent. Where official tariffs are available, they are used directly; where fares or traffic conditions are estimated, they are clearly labelled as estimates.

## Step 0: Explore India

The Explore page (`/explore`) turns the whole country into a playground. A tile map shows all 28 states and 8 union territories as equal tiles placed roughly by geography; picking one opens its capital, languages, best season, signature food, festivals, a fun fact, permit or advisory tips, and 4–8 cities and places. Search understands places, dishes and festivals ("biryani" finds Telangana, "Hornbill" finds Nagaland, "bombay" finds Mumbai). Three games help undecided travellers: a swipe deck (drag a city card right to save it, left to skip), a spin wheel that keeps the speed of your drag and slows with friction, and a guess-the-state quiz with dish, festival and landmark clues. Saved places form a bucket list you can rank by dragging. Cities where SmartJourney prices rides (Bengaluru, Delhi, Mumbai, Hyderabad, Chennai, Kolkata, Jaipur, Agra, Varanasi, Goa and Mysuru) link straight into Plan and Move; everywhere else is clearly marked "ride pricing coming soon".

## Step 1: Plan Your Trip

Visitors begin on the landing page, where they can explore a clear four-step overview, see a sample route comparison, and switch between light and dark themes. After signing in, the traveller enters a single sentence describing where they want to go, how many days they have, their preferred timing, and their total budget. The Trip Planner parses those details into a structured itinerary and calculates every leg and daily total in code. If the sentence names a place we don't price yet — "3 days in Shimla" — the planner says so honestly instead of guessing, and offers to explore that state or plan a covered city. An interactive budget slider lets the user lower or raise their budget and immediately watch the itinerary re-optimise—for example, switching an expensive cab leg to the metro while showing the exact rupees saved.

## Step 2: Move Smartly

The Transport Companion works in all 11 priced cities — pick a city chip and its landmarks load. It compares walking, metro, bus, auto-rickshaw, cab, and combined options such as bus plus last-mile auto for any route. Each option is ranked using real route geometry, time-of-day traffic scaling, official or estimated fares, and carbon emissions compared against taking a cab everywhere. After 9:00 PM, built-in night safety rules automatically lower the ranking of long walks and late buses, helping students and solo travellers pick safer corridors without guesswork. Every recommendation includes a short explanation showing exactly why the top choice won, and race-bar charts show fare and door-to-door minutes side by side.

## Step 3: Match and Split the Fare

The Companion Matcher helps users cut travel costs safely by identifying people heading along the same leg within twenty minutes of their departure. Safety filters—including an eighteen-plus requirement and an optional same-gender filter—are applied before scoring compatibility. To protect privacy, profiles show only first names and college or workplace details, requests are masked, pickups use well-known public landmarks, and users can report or block accounts at any time.

## Accessibility and Everyday Comfort

SmartJourney AI supports multiple Indian languages, offers live English-keyboard transliteration so travellers can type in their preferred script without changing keyboards, and includes a persistent light and dark mode across every page. Everything works seamlessly on both desktop and mobile browsers. Buttons spark on click, cards tilt toward the pointer, sections reveal as you scroll, and every drag works with touch too; all of this motion switches off automatically for people who prefer reduced motion.
