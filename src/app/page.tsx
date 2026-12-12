import Link from "next/link";
import { LandingPrompt } from "@/components/LandingPrompt";

const STOPS = [
  {
    href: "/plan",
    name: "Plan",
    line: "One sentence in, a day-by-day plan out.",
    body: "Budget, days and night-safety are pulled from what you type. Every rupee in the plan is added up by code, not guessed by the AI.",
    dot: "bg-auto",
  },
  {
    href: "/move",
    name: "Move",
    line: "Metro, bus, auto, cab or walk — ranked, with a reason.",
    body: "Compare fare, minutes, estimated traffic and CO2 for any leg. Late at night it avoids long walks and empty bus stops.",
    dot: "bg-metro",
  },
  {
    href: "/match",
    name: "Match",
    line: "Someone on the same leg? Split the fare.",
    body: "Find students heading the same way within minutes of you. First name and college only, masked requests, public pickup points.",
    dot: "bg-leaf",
  },
] as const;

export default function Home() {
  return (
    <div className="space-y-14">
      <section className="pt-2 sm:pt-6">
        <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-sm text-ink-soft">
          <span aria-hidden className="h-2 w-2 rounded-full bg-leaf" />
          Now in Bengaluru
        </p>
        <h1 className="max-w-3xl text-[clamp(2.6rem,9vw,5.2rem)] font-extrabold leading-[0.95]">Kahaan jaana hai?</h1>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-soft">
          Tell us the trip in one line. We plan the days, pick the cheapest sensible way to get around, explain why — and find someone to split the ride with.
        </p>
        <div className="mt-7 max-w-3xl">
          <LandingPrompt />
        </div>
      </section>

      <section aria-labelledby="how-heading">
        <h2 id="how-heading" className="sr-only">
          How it works
        </h2>
        <div className="relative">
          <div aria-hidden className="absolute bottom-8 left-[22px] top-8 w-[3px] rounded bg-metro/25 md:bottom-auto md:left-8 md:right-8 md:top-[30px] md:h-[3px] md:w-auto" />
          <ol className="relative grid gap-4 md:grid-cols-3">
          {STOPS.map((s) => (
            <li key={s.href} className="relative">
              <Link
                href={s.href}
                className="group flex h-full gap-4 rounded-[20px] border border-line bg-card p-4 transition-colors hover:border-ink md:flex-col md:gap-3 md:p-5"
              >
                <span aria-hidden className={`relative z-10 mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border-[3px] border-ink ${s.dot}`} />
                <span className="block">
                  <span className="font-display block text-2xl font-extrabold">{s.name}</span>
                  <span className="mt-1 block font-semibold leading-snug">{s.line}</span>
                  <span className="mt-2 block text-sm leading-relaxed text-ink-soft">{s.body}</span>
                  <span className="mt-3 inline-block text-sm font-semibold text-metro underline-offset-4 group-hover:underline">Open {s.name}</span>
                </span>
              </Link>
            </li>
          ))}
          </ol>
        </div>
      </section>

      <section className="grid gap-6 rounded-[24px] bg-ink px-5 py-7 text-white sm:grid-cols-[1.2fr_1fr] sm:px-8">
        <div>
          <h2 className="text-2xl font-extrabold sm:text-3xl">A referee, not a reseller.</h2>
          <p className="mt-3 max-w-md leading-relaxed text-white/75">
            We don&apos;t sell tickets or take a cut from any operator. The AI reads your request and writes the explanation; fares, minutes and CO2 come from
            published tariffs and tested code. Anything estimated is marked <span className="rounded bg-auto px-1 text-ink">~₹ est.</span>
          </p>
        </div>
        <ul className="space-y-2 self-center text-[15px]">
          <li className="flex gap-2"><span aria-hidden className="text-auto">●</span>Hinglish and English understood</li>
          <li className="flex gap-2"><span aria-hidden className="text-auto">●</span>Night-time rules: shorter walks, no empty bus stops</li>
          <li className="flex gap-2"><span aria-hidden className="text-auto">●</span>Drag the budget and see exactly what changes</li>
          <li className="flex gap-2"><span aria-hidden className="text-auto">●</span>CO2 compared with taking a cab everywhere</li>
        </ul>
      </section>
    </div>
  );
}
