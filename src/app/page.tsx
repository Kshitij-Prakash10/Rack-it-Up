import Link from "next/link";
import { LandingPromptGate } from "@/components/LandingPromptGate";

const STEPS = [
  {
    num: "01",
    title: "Ask in one sentence",
    brief:
      "Type your trip naturally in English or Hinglish — include your budget, days, and travel time.",
    tag: "e.g. “2 days Bengaluru, ₹3000”",
    accent: "bg-auto text-ink",
    ring: "border-auto-deep/40",
  },
  {
    num: "02",
    title: "Get a priced day plan",
    brief:
      "SmartJourney builds a realistic itinerary with every cost totaled in code. Drag the budget slider to re-optimize live.",
    tag: "Live ₹ diff updates",
    accent: "bg-metro text-white",
    ring: "border-metro/40",
  },
  {
    num: "03",
    title: "Compare every mode",
    brief:
      "See metro, bus, auto, cab, and walking ranked side by side on fare, minutes, traffic, CO₂, and night safety.",
    tag: "Clear reason for #1",
    accent: "bg-ink text-white",
    ring: "border-ink/30",
  },
  {
    num: "04",
    title: "Split the ride safely",
    brief:
      "Find peers heading the same leg within ±20 min. Share costs using first-name-only profiles and public pickup points.",
    tag: "18+ & masked requests",
    accent: "bg-leaf text-white",
    ring: "border-leaf/40",
  },
] as const;

const MODULES = [
  {
    href: "/plan",
    badge: "01 · Plan",
    name: "Trip Planner",
    headline: "One sentence in, a day-by-day plan out.",
    body: "Turn a casual prompt into a structured, priced itinerary. Slide your budget down and watch cabs swap to metro with exact savings shown.",
    bullets: ["Hinglish & English parser", "Deterministic cost totals", "Live budget slider diff"],
    stat: "Auto-recalculates every ₹",
    dot: "bg-auto",
    topBar: "bg-auto",
    linkClass: "text-ink hover:text-metro",
  },
  {
    href: "/move",
    badge: "02 · Move",
    name: "Transport Companion",
    headline: "Metro, bus, auto, cab or walk — ranked with a reason.",
    body: "Compare fare, minutes, estimated traffic, and CO₂ on any leg. After 21:00, night safety rules automatically rank long walks and late buses lower.",
    bullets: ["Official & ~est. fare labels", "Time-of-day traffic scaling", "Night-safe scoring after 21:00"],
    stat: "Ranked by ₹ + time + CO₂",
    dot: "bg-metro",
    topBar: "bg-metro",
    linkClass: "text-metro hover:text-ink",
  },
  {
    href: "/match",
    badge: "03 · Match",
    name: "Companion Matcher",
    headline: "Someone on the same leg? Split the fare safely.",
    body: "Connect with students travelling the same route within minutes of you. See the exact per-head fare split before you decide to share.",
    bullets: ["First name & college only", "Opt-in same-gender filter", "Public pickup points & report"],
    stat: "Cut fare up to 50%",
    dot: "bg-leaf",
    topBar: "bg-leaf",
    linkClass: "text-leaf hover:text-ink",
  },
] as const;

const EXAMPLE_OPTIONS = [
  {
    mode: "Metro + Auto",
    fare: "₹78",
    time: "44 min",
    co2: "0.4 kg CO₂",
    badge: "Best pick",
    winner: true,
    note: "Saves ₹342 vs cab · Night-safe corridor",
  },
  {
    mode: "Auto-rickshaw",
    fare: "₹240",
    time: "39 min",
    co2: "1.1 kg CO₂",
    badge: "Faster",
    winner: false,
    note: "Official notified meter tariff",
  },
  {
    mode: "Cab",
    fare: "₹420",
    time: "36 min",
    co2: "2.3 kg CO₂",
    badge: "~₹ est.",
    winner: false,
    note: "Split 2 ways → ₹210/head with Match",
  },
] as const;

const TRUST_PILLARS = [
  {
    title: "₹0 commission",
    desc: "We don’t sell tickets or take a cut from any operator.",
  },
  {
    title: "Transparent estimates",
    desc: "Official tariffs where available; estimates clearly tagged ~₹ est.",
  },
  {
    title: "Night-safe by default",
    desc: "Long walks and late buses rank lower automatically after 21:00.",
  },
  {
    title: "Privacy-first Match",
    desc: "First name only, masked connect, and public pickup landmarks.",
  },
] as const;

export default function Home() {
  return (
    <div className="space-y-16 pb-4">
        {/* 1. HERO SECTION */}
        <section className="relative overflow-hidden rounded-[28px] border border-line bg-card p-6 shadow-[0_20px_50px_-28px_rgba(30,21,55,0.2)] sm:p-10">
          {/* Decorative transit SVG backdrop */}
          <svg
            aria-hidden
            viewBox="0 0 800 400"
            className="pointer-events-none absolute -right-12 -top-10 h-[115%] w-[65%] opacity-[0.07]"
            preserveAspectRatio="xMidYMid slice"
          >
            <path
              d="M20 80 C 180 80, 220 220, 420 220 S 660 110, 820 110"
              fill="none"
              stroke="#6b2fa0"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M0 280 C 160 280, 240 160, 460 160 S 660 320, 820 320"
              fill="none"
              stroke="#ffc93c"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray="6 18"
            />
            <path
              d="M140 -20 C 190 120, 320 180, 380 420"
              fill="none"
              stroke="#176b3b"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <circle cx="420" cy="220" r="14" fill="#6b2fa0" />
            <circle cx="460" cy="160" r="12" fill="#ffc93c" />
          </svg>

          <div className="relative z-10 grid gap-8 lg:grid-cols-[1.28fr_0.92fr] lg:items-center">
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-leaf/25 bg-leaf-soft px-3 py-1 text-xs font-bold text-leaf">
                  <span aria-hidden className="h-2 w-2 rounded-full bg-leaf" />
                  Now in Bengaluru
                </span>
                <span className="inline-flex items-center rounded-full border border-line bg-paper px-3 py-1 text-xs font-semibold text-ink-soft">
                  Neutral · Budget-first · Hinglish ready
                </span>
              </div>

              <h1 className="font-display text-[clamp(2.45rem,7vw,4.35rem)] font-extrabold leading-[0.96] tracking-tight text-ink">
                Kahaan jaana hai?
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
                Tell us your trip in one sentence. SmartJourney plans your days, compares metro,
                bus, auto, and cab with clear reasons, and finds someone on your leg to split the fare.
              </p>

              <div className="mt-6">
                <LandingPromptGate />
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-ink-soft">
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden className="h-2 w-2 rounded-full bg-auto" />
                  ₹0 commission
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden className="h-2 w-2 rounded-full bg-metro" />
                  Night rules after 21:00
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden className="h-2 w-2 rounded-full bg-leaf" />
                  CO₂ compared vs cab
                </span>
                <a
                  href="#how-it-works"
                  className="text-metro underline decoration-metro/35 underline-offset-4 hover:decoration-metro"
                >
                  See how it works ↓
                </a>
              </div>
            </div>

            {/* Live visual preview card */}
            <aside
              aria-label="Sample comparison preview"
              className="rounded-[24px] border border-line bg-paper/90 p-4 shadow-sm sm:p-5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-metro">
                    Sample Decision
                  </p>
                  <p className="font-display text-base font-extrabold text-ink">
                    MG Road → Indiranagar
                  </p>
                </div>
                <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold text-auto">
                  9:40 pm
                </span>
              </div>

              <ul className="mt-3 space-y-2.5">
                {EXAMPLE_OPTIONS.map((opt) => (
                  <li
                    key={opt.mode}
                    className={`rounded-2xl border p-3 transition-colors ${
                      opt.winner
                        ? "border-metro bg-card shadow-sm"
                        : "border-line bg-card/65"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-extrabold text-ink">
                          {opt.mode}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            opt.winner
                              ? "bg-auto text-ink"
                              : "bg-paper text-ink-soft"
                          }`}
                        >
                          {opt.badge}
                        </span>
                      </div>
                      <span className="font-display text-base font-extrabold text-ink">
                        {opt.fare}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[11px] text-ink-soft">
                      <span>{opt.note}</span>
                      <span className="font-semibold">
                        {opt.time} · {opt.co2}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-3 flex items-center justify-between rounded-xl bg-leaf-soft px-3 py-2 text-xs font-semibold text-leaf">
                <span>SmartJourney explains every ranking</span>
                <Link href="/move" className="underline underline-offset-2 hover:text-ink">
                  Try Move →
                </Link>
              </div>
            </aside>
          </div>
        </section>

        {/* 2. HOW IT WORKS — 4-STEP BRIEF */}
        <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-20">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">
                How it works
              </p>
              <h2
                id="how-heading"
                className="font-display mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl"
              >
                From one sentence to your smartest ride.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-ink-soft">
              A quick 4-step look at how SmartJourney turns everyday travel decisions into clear,
              budget-safe recommendations.
            </p>
          </div>

          <div className="relative">
            {/* Horizontal connecting transit line on desktop */}
            <div
              aria-hidden
              className="pointer-events-none absolute left-10 right-10 top-7 hidden h-[3px] rounded-full bg-metro/20 lg:block"
            />

            <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step) => (
                <li
                  key={step.num}
                  className={`relative flex flex-col rounded-[22px] border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-md ${step.ring}`}
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span
                      className={`relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full font-display text-sm font-extrabold shadow-sm ${step.accent}`}
                    >
                      {step.num}
                    </span>
                    <span className="rounded-full bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink-soft">
                      {step.tag}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-extrabold leading-snug text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{step.brief}</p>
                </li>
              ))}
            </ol>
          </div>

          {/* Concise design brief strip */}
          <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-metro/20 bg-metro-soft/65 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm leading-relaxed text-ink">
              <strong className="font-display font-extrabold text-metro">In short:</strong> Code
              owns every rupee, minute, and gram of CO₂ — the AI simply understands your sentence
              and explains the winner in plain language.
            </p>
            <Link
              href="/plan"
              className="inline-flex shrink-0 items-center justify-center rounded-full bg-ink px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-metro"
            >
              Try a sample plan →
            </Link>
          </div>
        </section>

        {/* 3. CORE MODULES: PLAN → MOVE → MATCH */}
        <section aria-labelledby="modules-heading">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">
              One app, three tools
            </p>
            <h2
              id="modules-heading"
              className="font-display mt-1 text-3xl font-extrabold tracking-tight text-ink"
            >
              Plan → Move → Match
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {MODULES.map((m) => (
              <Link
                key={m.href}
                href={m.href}
                className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-line bg-card transition-all hover:-translate-y-0.5 hover:border-ink hover:shadow-[0_18px_40px_-24px_rgba(30,21,55,0.28)]"
              >
                <div aria-hidden className={`h-1.5 w-full ${m.topBar}`} />
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-soft">
                      <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${m.dot}`} />
                      {m.badge}
                    </span>
                    <span className="rounded-full bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-ink-soft">
                      {m.stat}
                    </span>
                  </div>

                  <h3 className="font-display mt-4 text-2xl font-extrabold text-ink">{m.name}</h3>
                  <p className="mt-1.5 text-sm font-semibold leading-snug text-ink/90">
                    {m.headline}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">{m.body}</p>

                  <ul className="mt-4 space-y-1.5 border-t border-line pt-4 text-xs font-medium text-ink-soft">
                    {m.bullets.map((b) => (
                      <li key={b} className="flex items-center gap-2">
                        <span aria-hidden className="text-leaf font-bold">
                          ✓
                        </span>
                        {b}
                      </li>
                    ))}
                  </ul>

                  <span
                    className={`mt-5 inline-flex items-center gap-1.5 text-sm font-bold underline-offset-4 group-hover:underline ${m.linkClass}`}
                  >
                    Open {m.name} <span aria-hidden>→</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 4. TRUST / REFEREE SECTION */}
        <section className="grid gap-8 rounded-[28px] bg-ink px-6 py-8 text-white sm:px-10 sm:py-10 lg:grid-cols-[1.1fr_1.1fr] lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-auto">
              Built for everyday India
            </p>
            <h2 className="font-display mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">
              A referee, not a reseller.
            </h2>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">
              They sell you the flight and hotel. Maps shows you routes. SmartJourney referees the
              ₹40-vs-₹180 decisions you make six times a day once you land — and tells you{" "}
              <em>why</em>.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/move"
                className="rounded-full bg-auto px-5 py-2.5 text-sm font-bold text-ink transition-transform hover:scale-[1.02]"
              >
                Compare rides now
              </Link>
              <Link
                href="/match"
                className="rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-white/20"
              >
                Explore ride Match
              </Link>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {TRUST_PILLARS.map((pillar) => (
              <div
                key={pillar.title}
                className="rounded-2xl border border-white/12 bg-white/[0.06] p-4"
              >
                <p className="font-display text-base font-extrabold text-auto">{pillar.title}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-white/75">{pillar.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. BOTTOM CTA BANNER */}
        <section className="flex flex-col items-start justify-between gap-5 rounded-[24px] border border-metro/25 bg-gradient-to-r from-metro-soft via-card to-leaf-soft/60 px-6 py-7 sm:flex-row sm:items-center sm:px-9">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
              Ready to plan your next trip?
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              Create your free account or log in to save preferences and start planning, comparing, and splitting rides.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/signup"
              className="rounded-full bg-metro px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-ink"
            >
              Sign up free →
            </Link>
            <Link
              href="/login"
              className="rounded-full border border-ink/20 bg-card px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:border-ink"
            >
              Log in
            </Link>
          </div>
        </section>
      </div>
  );
}
