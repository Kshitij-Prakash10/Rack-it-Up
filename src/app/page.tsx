"use client";

import Link from "next/link";
import { LandingPrompt } from "@/components/LandingPrompt";
import { usePreferences } from "@/components/site/PreferencesProvider";

export default function Home() {
  const { t } = usePreferences();
  const stops = [
    { href: "/plan", name: t("plan"), line: t("planLine"), body: t("planBody"), dot: "bg-auto" },
    { href: "/move", name: t("move"), line: t("moveLine"), body: t("moveBody"), dot: "bg-metro" },
    { href: "/match", name: t("match"), line: t("matchLine"), body: t("matchBody"), dot: "bg-leaf" },
  ];

  return (
    <div className="space-y-14">
      <section className="relative overflow-hidden rounded-[28px] border border-line bg-card px-5 pb-7 pt-6 shadow-[0_22px_60px_rgba(30,21,55,0.08)] sm:px-8 sm:pb-9 sm:pt-8">
        <div aria-hidden className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-metro-soft blur-2xl" />
        <div aria-hidden className="absolute -bottom-28 right-16 h-56 w-56 rounded-full bg-auto/20 blur-3xl" />
        <div className="relative">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-paper px-3 py-1 text-sm text-ink-soft">
            <span aria-hidden className="h-2 w-2 rounded-full bg-leaf" />
            {t("nowInBengaluru")}
          </p>
          <h1 className="max-w-3xl text-[clamp(2.6rem,9vw,5.2rem)] font-extrabold leading-[0.95]">{t("heroTitle")}</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">{t("heroDescription")}</p>
          <div className="mt-7 max-w-3xl">
            <LandingPrompt />
          </div>
          <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-ink-soft">
            <span className="rounded-full border border-line bg-paper px-3 py-1.5">🇮🇳 Bengaluru first</span>
            <span className="rounded-full border border-line bg-paper px-3 py-1.5">₹ budget-first</span>
            <span className="rounded-full border border-line bg-paper px-3 py-1.5">♻️ CO2-aware estimates</span>
          </div>
        </div>
      </section>

      <section aria-labelledby="how-heading">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-metro">One trip · three useful views</p>
            <h2 id="how-heading" className="mt-1 text-2xl font-extrabold">Plan it. Move smarter. Share the ride.</h2>
          </div>
          <Link className="hidden text-sm font-semibold text-metro underline-offset-4 hover:underline sm:inline" href="/move">Compare a ride →</Link>
        </div>
        <div className="relative">
          <div aria-hidden className="absolute bottom-8 left-[22px] top-8 w-[3px] rounded bg-metro/25 md:bottom-auto md:left-8 md:right-8 md:top-[30px] md:h-[3px] md:w-auto" />
          <ol className="relative grid gap-4 md:grid-cols-3">
            {stops.map((stop, index) => (
              <li key={stop.href} className="relative">
                <Link
                  href={stop.href}
                  className="group flex h-full gap-4 rounded-[20px] border border-line bg-card p-4 transition-all hover:-translate-y-1 hover:border-metro hover:shadow-[0_12px_28px_rgba(30,21,55,0.10)] md:flex-col md:gap-3 md:p-5"
                >
                  <span className={"relative z-10 mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border-[3px] border-ink " + stop.dot}>
                    <span className="sr-only">{index + 1}</span>
                  </span>
                  <span className="block">
                    <span className="font-display block text-2xl font-extrabold">{stop.name}</span>
                    <span className="mt-1 block font-semibold leading-snug">{stop.line}</span>
                    <span className="mt-2 block text-sm leading-relaxed text-ink-soft">{stop.body}</span>
                    <span className="mt-3 inline-block text-sm font-semibold text-metro underline-offset-4 group-hover:underline">{t("open")} {stop.name} →</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="grid gap-6 rounded-[24px] bg-brand px-5 py-7 text-white sm:grid-cols-[1.2fr_1fr] sm:px-8">
        <div>
          <h2 className="text-2xl font-extrabold sm:text-3xl">{t("bannerTitle")}</h2>
          <p className="mt-3 max-w-md leading-relaxed text-white/80">{t("bannerBody")}</p>
        </div>
        <ul className="space-y-2 self-center text-[15px]">
          <li className="flex gap-2"><span aria-hidden className="text-auto">●</span>{t("capabilityEnglish")}</li>
          <li className="flex gap-2"><span aria-hidden className="text-auto">●</span>{t("capabilityNight")}</li>
          <li className="flex gap-2"><span aria-hidden className="text-auto">●</span>{t("capabilityBudget")}</li>
          <li className="flex gap-2"><span aria-hidden className="text-auto">●</span>{t("capabilityCo2")}</li>
        </ul>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <Link href="/move?from=blr_airport&to=indiranagar&at=22%3A00" className="rounded-[18px] border border-line bg-card p-4 transition-colors hover:border-metro">
          <p className="text-xs font-bold uppercase tracking-wide text-metro">Late arrival</p>
          <p className="mt-1 font-semibold">Airport → Indiranagar after 22:00</p>
          <p className="mt-1 text-sm text-ink-soft">Compare the available estimates for one Bengaluru leg.</p>
        </Link>
        <Link href="/plan?q=Airport%20se%20Indiranagar%20hostel%20raat%2010%20baje%2C%202%20din%20Bangalore%20ghoomna%20hai%2C%20budget%203000%2C%20safe%20travel%20chahiye" className="rounded-[18px] border border-line bg-card p-4 transition-colors hover:border-metro">
          <p className="text-xs font-bold uppercase tracking-wide text-leaf">Budget planner</p>
          <p className="mt-1 font-semibold">Two days under ₹3,000</p>
          <p className="mt-1 text-sm text-ink-soft">Try the hackathon&apos;s Bengaluru demo journey.</p>
        </Link>
        <Link href="/match?from=blr_airport&to=indiranagar&at=22%3A00" className="rounded-[18px] border border-line bg-card p-4 transition-colors hover:border-metro">
          <p className="text-xs font-bold uppercase tracking-wide text-auto-deep">Shared ride demo</p>
          <p className="mt-1 font-semibold">Explore a sample fare split</p>
          <p className="mt-1 text-sm text-ink-soft">Uses fictional profiles; no real riders are contacted.</p>
        </Link>
      </section>
    </div>
  );
}
