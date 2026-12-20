"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { AtlasState } from "@/features/explore/atlas";
import { passportBadges } from "@/features/explore/passport";
import { inSeason, MONTH_NAMES } from "@/features/explore/seasons";
import { flattenCities, REGION_LABEL, REGIONS } from "@/features/explore/shared";
import type { City } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";
import type { Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { atlasEn, cityLabel as atlasCityLabel } from "@/i18n/atlas/display";
import type { Messages } from "@/i18n/messages";
import { cityName, stateName } from "@/i18n/names";
import { regionColor, regionInk, REGION_EMOJI } from "../explore/regionStyle";
import { isNumber, isString, isStringArray, useBucket, useStored } from "../explore/useStored";
import { CountUp } from "../motion/CountUp";
import { isTripList, useSession, type Trip } from "../site/SessionProvider";

const EMPTY: string[] = [];
const NO_TRIPS: Trip[] = [];

const TOOLS = [
  { href: "/plan", emoji: "📝", accent: "var(--color-auto)" },
  { href: "/move", emoji: "🚇", accent: "var(--color-metro)" },
  { href: "/match", emoji: "🤝", accent: "var(--color-leaf)" },
  { href: "/explore", emoji: "🗺️", accent: "var(--rg-south)" },
  { href: "/seasons", emoji: "🌦️", accent: "var(--rg-north)" },
  { href: "/passport", emoji: "🛂", accent: "var(--rg-islands)" },
  { href: "/packing", emoji: "🎒", accent: "var(--rg-central)" },
  { href: "/explore?tab=quiz", emoji: "🧠", accent: "var(--rg-east)" },
] as const;

type HubCopy = {
  quickStart: string;
  continuePlanning: string;
  reopenNote: string;
  emptyTripsTitle: string;
  emptyTripsCta: string;
  emptyTripsExplore: string;
  setHomeCity: string;
  changeHomeCity: string;
  passportProgress: string;
  openPassport: string;
};

const HUB_COPY: Record<Locale, HubCopy> = {
  en: {
    quickStart: "Jump right in",
    continuePlanning: "Continue planning",
    reopenNote: "Opening a saved journey regenerates the itinerary from your saved request using current tariffs and routing; the summary cost shown below is from when you saved it.",
    emptyTripsTitle: "No saved journeys yet",
    emptyTripsCta: "Plan your first trip",
    emptyTripsExplore: "Browse destinations",
    setHomeCity: "Set home city",
    changeHomeCity: "Change",
    passportProgress: "Passport progress",
    openPassport: "Open travel journal",
  },
  hi: {
    quickStart: "तुरंत शुरू करें",
    continuePlanning: "योजना जारी रखें",
    reopenNote: "सहेजी गई यात्रा खोलने पर आपके सहेजे अनुरोध से वर्तमान दरों और रूटिंग के साथ नई योजना बनती है; नीचे दिखाया गया खर्च सहेजते समय का सारांश है।",
    emptyTripsTitle: "अभी कोई सहेजी गई यात्रा नहीं है",
    emptyTripsCta: "पहली यात्रा प्लान करें",
    emptyTripsExplore: "गंतव्य देखें",
    setHomeCity: "गृह शहर चुनें",
    changeHomeCity: "बदलें",
    passportProgress: "पासपोर्ट प्रगति",
    openPassport: "ट्रैवल जर्नल खोलें",
  },
  kn: {
    quickStart: "ತಕ್ಷಣ ಪ್ರಾರಂಭಿಸಿ",
    continuePlanning: "ಯೋಜನೆಯನ್ನು ಮುಂದುವರಿಸಿ",
    reopenNote: "ಉಳಿಸಿದ ಪ್ರವಾಸವನ್ನು ತೆರೆದಾಗ ಪ್ರಸ್ತುತ ದರಗಳು ಮತ್ತು ಮಾರ್ಗಗಳೊಂದಿಗೆ ನಿಮ್ಮ ಉಳಿಸಿದ ವಿನಂತಿಯಿಂದ ಯೋಜನೆ ಮರುನಿರ್ಮಾಣವಾಗುತ್ತದೆ; ಕೆಳಗಿನ ವೆಚ್ಚವು ಉಳಿಸಿದ ಸಮಯದ ಸಾರಾಂಶವಾಗಿದೆ.",
    emptyTripsTitle: "ಇನ್ನೂ ಯಾವುದೇ ಉಳಿಸಿದ ಪ್ರವಾಸಗಳಿಲ್ಲ",
    emptyTripsCta: "ಮೊದಲ ಪ್ರವಾಸ ಯೋಜಿಸಿ",
    emptyTripsExplore: "ಸ್ಥಳಗಳನ್ನು ನೋಡಿ",
    setHomeCity: "ತವರು ನಗರ ಹೊಂದಿಸಿ",
    changeHomeCity: "ಬದಲಿಸಿ",
    passportProgress: "ಪಾಸ್‌ಪೋರ್ಟ್ ಪ್ರಗತಿ",
    openPassport: "ಪ್ರಯಾಣ ಜರ್ನಲ್ ತೆರೆಯಿರಿ",
  },
  ta: {
    quickStart: "உடனே தொடங்குங்கள்",
    continuePlanning: "திட்டமிடலைத் தொடரவும்",
    reopenNote: "சேமித்த பயணத்தைத் திறக்கும்போது தற்போதைய கட்டணங்கள் மற்றும் வழித்தடங்களுடன் உங்கள் சேமித்த கோரிக்கையிலிருந்து திட்டம் மீண்டும் உருவாக்கப்படும்; கீழே உள்ள தொகை சேமித்த நேரத்தின் சுருக்கம்.",
    emptyTripsTitle: "சேமித்த பயணங்கள் இன்னும் இல்லை",
    emptyTripsCta: "முதல் பயணத்தைத் திட்டமிடுங்கள்",
    emptyTripsExplore: "இலக்குகளைப் பாருங்கள்",
    setHomeCity: "சொந்த நகரத்தைத் தேர்ந்தெடு",
    changeHomeCity: "மாற்று",
    passportProgress: "பாஸ்போர்ட் முன்னேற்றம்",
    openPassport: "பயணக் குறிப்பேட்டைத் திற",
  },
  te: {
    quickStart: "వెంటనే ప్రారంభించండి",
    continuePlanning: "ప్లానింగ్ కొనసాగించండి",
    reopenNote: "సేవ్ చేసిన ప్రయాణాన్ని తెరిచినప్పుడు ప్రస్తుత ఛార్జీలు మరియు రూటింగ్‌తో మీ సేవ్ చేసిన అభ్యర్థన నుండి ప్లాన్ మళ్లీ రూపొందించబడుతుంది; క్రింద చూపిన ఖర్చు సేవ్ చేసినప్పటి సారాంశం.",
    emptyTripsTitle: "ఇంకా సేవ్ చేసిన ప్రయాణాలు లేవు",
    emptyTripsCta: "మొదటి ప్రయాణం ప్లాన్ చేయండి",
    emptyTripsExplore: "గమ్యస్థానాలు చూడండి",
    setHomeCity: "స్వస్థల నగరాన్ని ఎంచుకోండి",
    changeHomeCity: "మార్చండి",
    passportProgress: "పాస్‌పోర్ట్ పురోగతి",
    openPassport: "ట్రావెల్ జర్నల్ తెరవండి",
  },
  mr: {
    quickStart: "लगेच सुरू करा",
    continuePlanning: "नियोजन सुरू ठेवा",
    reopenNote: "जतन केलेली सहल उघडल्यास तुमच्या जतन केलेल्या विनंतीवरून सध्याच्या दरांनुसार योजना पुन्हा तयार होते; खालील खर्च जतन करतानाचा सारांश आहे.",
    emptyTripsTitle: "अजून जतन केलेल्या सहली नाहीत",
    emptyTripsCta: "पहिली सहल नियोजित करा",
    emptyTripsExplore: "गंतव्ये पहा",
    setHomeCity: "मूळ शहर निवडा",
    changeHomeCity: "बदला",
    passportProgress: "पासपोर्ट प्रगती",
    openPassport: "प्रवास जर्नल उघडा",
  },
};

function Ring({ value, max, label, aria }: { value: number; max: number; label: string; aria: Messages["dashboard"]["ringLabel"] }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const pct = max ? value / max : 0;
  return (
    <svg viewBox="0 0 84 84" className="h-20 w-20 -rotate-90" role="img" aria-label={aria(label, value, max)}>
      <circle cx="42" cy="42" r={r} fill="none" stroke="var(--color-line)" strokeWidth="8" />
      <circle
        cx="42"
        cy="42"
        r={r}
        fill="none"
        stroke="url(#ring)"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        className="transition-[stroke-dashoffset] duration-700 motion-reduce:transition-none"
      />
      <defs>
        <linearGradient id="ring" x1="0" x2="1">
          <stop offset="0" stopColor="var(--color-metro)" />
          <stop offset="1" stopColor="#00b894" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function greeting(d: Messages["dashboard"]): string {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  return h < 12 ? d.morning : h < 17 ? d.afternoon : d.evening;
}

export function Dashboard({ states, month, dayOfYear, name }: { states: AtlasState[]; month: number; dayOfYear: number; name: string | null }) {
  const { me, syncing } = useSession();
  const { locale, t } = useI18n();
  const D = t.dashboard;
  const H = HUB_COPY[locale];
  const monthName = t.names.months[month] ?? MONTH_NAMES[month];
  const cityLabel = (c: string) => (CITY_INFO[c as City] ? cityName(t, c, CITY_INFO[c as City].label) : c);
  const bucket = useBucket();
  const [visited] = useStored<string[]>("sj_visited", EMPTY, isStringArray);
  const [quizBest] = useStored<number>("sj_quiz_best", 0, isNumber);
  const [home] = useStored<string>("sj_home_city", "", isString);
  const [trips, setTrips] = useStored<Trip[]>("sj_trips", NO_TRIPS, isTripList);

  const cities = useMemo(() => flattenCities(states), [states]);
  const byId = useMemo(() => new Map(cities.map((c) => [c.id, c])), [cities]);
  const saved = bucket.ids.map((id) => byId.get(id)).filter((c): c is NonNullable<typeof c> => Boolean(c));
  const badges = passportBadges(states, visited);
  const earned = badges.filter((b) => b.earned);
  // Season maths reads the English best-time strings; show the (possibly translated) states.
  const seasonIds = new Set(inSeason(states.map((s) => ({ ...s, bestTime: atlasEn(s).bestTime })), month).map((s) => s.id));
  const season = states.filter((s) => seasonIds.has(s.id));
  const picks = [...season].sort((a, b) => Number(b.cities.some((c) => c.live)) - Number(a.cities.some((c) => c.live))).slice(0, 6);
  // A different idea each day, same for everyone that day.
  const idea = cities[dayOfYear % cities.length];
  const visitedSet = new Set(visited);
  const signedIn = me?.signedIn ?? Boolean(name);
  const who = name ?? me?.user?.displayName ?? me?.user?.username ?? null;
  const visitedPct = states.length ? Math.round((visitedSet.size / states.length) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* Personal Travel Hub Hero */}
      <section className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#0e0b22] via-[#211548] to-[#0f383a] p-6 text-on-night sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#5324c4]/30 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 left-8 h-64 w-64 rounded-full bg-[#00b894]/25 blur-3xl" />

        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-auto">{D.kicker(monthName)}</p>
            <h1 suppressHydrationWarning className="font-display text-3xl font-extrabold leading-tight sm:text-5xl">
              {greeting(D)}, <span className="text-auto">{who ?? D.traveller}</span>
            </h1>
            <p className="max-w-xl text-sm text-white/85 sm:text-base">
              {D.lede}{signedIn ? D.ledeSynced : D.ledeLocal}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {home ? (
                <span className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/20">
                  <span aria-hidden>📍</span>
                  <span>{D.homeCity(cityLabel(home))}</span>
                  <Link href="/settings" className="underline underline-offset-2 opacity-80 hover:opacity-100">
                    {H.changeHomeCity}
                  </Link>
                </span>
              ) : (
                <Link
                  href="/settings"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold text-white/90 ring-1 ring-white/20 transition hover:bg-white/20"
                >
                  <span aria-hidden>📍</span> {H.setHomeCity}
                </Link>
              )}
              {signedIn ? (
                <span className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold ring-1 ring-white/20">
                  <span aria-hidden className="sj-live-dot h-2 w-2 rounded-full bg-[#6ee0a4]" />
                  {syncing ? D.syncing : D.synced}
                </span>
              ) : null}
            </div>
          </div>

          {!signedIn ? (
            <div className="flex flex-wrap gap-2">
              <Link href="/signup" className="press rounded-xl bg-auto px-4 py-2.5 text-sm font-extrabold text-on-auto">
                {D.createAccount}
              </Link>
              <Link href="/login" className="press rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold text-white ring-1 ring-white/25 hover:bg-white/20">
                {D.signIn}
              </Link>
            </div>
          ) : null}
        </div>

        {/* Quick shortcuts into Plan / Move / Explore */}
        <div className="relative mt-6 grid gap-3 sm:grid-cols-3">
          {[
            { href: "/plan", emoji: "📝", title: D.tools[0]?.title ?? "Plan", body: D.tools[0]?.body ?? "", primary: true },
            { href: "/move", emoji: "🚇", title: D.tools[1]?.title ?? "Move", body: D.tools[1]?.body ?? "", primary: false },
            { href: "/explore", emoji: "🗺️", title: D.tools[3]?.title ?? "Explore", body: D.tools[3]?.body ?? "", primary: false },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`press flex items-center gap-3 rounded-xl p-3.5 transition ${
                item.primary
                  ? "bg-auto text-on-auto shadow-sm"
                  : "bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/15"
              }`}
            >
              <span aria-hidden className="text-2xl">{item.emoji}</span>
              <span className="min-w-0">
                <span className="block font-display text-sm font-extrabold leading-tight">{item.title}</span>
                <span className={`block truncate text-xs ${item.primary ? "text-on-auto/80" : "text-white/75"}`}>{item.body}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Real progress & stats */}
      <section aria-label={D.yourStats} className="stagger grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Link
          href="/passport"
          className="press flex flex-col items-start gap-3 rounded-[20px] border border-line bg-card p-4 transition hover:border-metro sm:flex-row sm:items-center"
        >
          <div className="relative grid shrink-0 place-items-center">
            <Ring value={visitedSet.size} max={states.length} label={D.statesVisited} aria={D.ringLabel} />
            <span className="absolute font-display text-base font-extrabold tabular-nums">{visitedPct}%</span>
          </div>
          <div className="min-w-0">
            <p className="font-display text-2xl font-extrabold tabular-nums">
              <CountUp to={visitedSet.size} />
              <span className="text-sm font-bold text-ink-soft">/{states.length}</span>
            </p>
            <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{D.statesVisited}</p>
          </div>
        </Link>

        {[
          { n: bucket.ids.length, l: D.bucket, e: "🧳", href: "/explore?tab=bucket" },
          { n: earned.length, l: D.badgesOf(badges.length), e: "🏅", href: "/passport" },
          { n: quizBest, l: D.quizBest, e: "🧠", href: "/explore?tab=quiz" },
        ].map((x) => (
          <Link
            key={x.l}
            href={x.href}
            className="press group flex flex-col justify-between rounded-[20px] border border-line bg-card p-4 transition hover:border-metro"
          >
            <span aria-hidden className="text-2xl">{x.e}</span>
            <div className="mt-2">
              <p className="font-display text-3xl font-extrabold tabular-nums"><CountUp to={x.n} /></p>
              <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{x.l}</p>
            </div>
          </Link>
        ))}
      </section>

      {/* Continue planning / Recently saved journeys */}
      <section className="space-y-4 rounded-[20px] border border-line bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">{H.continuePlanning}</p>
            <h2 className="font-display text-2xl font-extrabold">{D.savedTrips}</h2>
          </div>
          <Link href="/plan" className="rounded-xl border border-line bg-paper px-3.5 py-2 text-xs font-bold text-metro hover:border-metro">
            {D.planNew} →
          </Link>
        </div>

        {trips.length ? (
          <>
            <p className="rounded-xl bg-paper px-3.5 py-2.5 text-xs text-ink-soft">
              {H.reopenNote}
            </p>
            <ul className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {trips.map((trip) => (
                <li key={trip.id} className="flex flex-col rounded-[20px] border border-line bg-paper p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-metro">
                    {D.tripMeta(cityLabel(trip.city), trip.days)}
                  </p>
                  <p className="mt-1.5 line-clamp-2 flex-1 font-semibold text-ink">“{trip.q}”</p>
                  <p className="mt-2 text-sm font-semibold tabular-nums text-ink-soft">
                    {D.tripCost(trip.totalInr.toLocaleString("en-IN"), trip.budgetInr ? trip.budgetInr.toLocaleString("en-IN") : null)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href={`/plan?q=${encodeURIComponent(trip.q)}`}
                      className="press rounded-xl bg-metro px-3.5 py-2 text-xs font-bold text-white"
                    >
                      {D.openPlan}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setTrips(trips.filter((x) => x.id !== trip.id))}
                      className="press rounded-xl border border-line bg-card px-3 py-2 text-xs font-bold text-ink-soft hover:border-signal hover:text-signal"
                      aria-label={D.removeTrip(trip.q)}
                    >
                      {D.remove}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="rounded-[20px] border border-dashed border-line bg-paper p-6 text-center">
            <p className="font-display text-lg font-extrabold text-ink">{H.emptyTripsTitle}</p>
            <p className="mx-auto mt-1 max-w-lg text-sm text-ink-soft">
              {D.noTrips} <strong>{D.noTripsSave}</strong> {D.noTripsEnd(signedIn)}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link href="/plan" className="press rounded-xl bg-metro px-4 py-2.5 text-sm font-bold text-white">
                {H.emptyTripsCta}
              </Link>
              <Link href="/explore" className="press rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-bold text-ink hover:border-metro">
                {H.emptyTripsExplore}
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Saved destinations + Passport progress */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-[20px] border border-line bg-card p-5 sm:p-6">
          <div className="flex items-end justify-between gap-2">
            <h2 className="font-display text-xl font-extrabold">{D.bucketTitle}</h2>
            <Link href="/explore?tab=bucket" className="text-sm font-bold text-metro hover:underline">{D.rank}</Link>
          </div>
          {saved.length ? (
            <ol className="space-y-2">
              {saved.slice(0, 6).map((c, i) => (
                <li key={c.id} className="flex items-center gap-3 rounded-xl bg-paper px-3 py-2.5">
                  <span
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-lg font-display text-xs font-extrabold tabular-nums"
                    style={{ background: regionColor(c.region), color: regionInk(c.region) }}
                  >
                    {i + 1}
                  </span>
                  <Link href={`/explore?state=${c.stateId}`} className="min-w-0 flex-1 truncate font-semibold hover:text-metro">
                    {atlasCityLabel(c)}{" "}
                    <span className="text-xs font-normal text-ink-soft">· {t.names.states[c.stateId] ?? c.stateName}</span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <div className="rounded-xl border border-dashed border-line bg-paper p-5 text-sm text-ink-soft">
              {D.nothingSaved}{" "}
              <Link href="/explore" className="font-bold text-metro hover:underline">{D.swipeSome}</Link>
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-[20px] border border-line bg-card p-5 sm:p-6">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-metro">{H.passportProgress}</p>
              <h2 className="font-display text-xl font-extrabold">{D.byRegion}</h2>
            </div>
            <Link href="/passport" className="text-sm font-bold text-metro hover:underline">{H.openPassport}</Link>
          </div>
          <ul className="space-y-2.5">
            {REGIONS.map((r) => {
              const all = states.filter((s) => s.region === r);
              const have = all.filter((s) => visitedSet.has(s.id)).length;
              return (
                <li key={r} className="grid grid-cols-[120px_1fr_auto] items-center gap-3 text-sm">
                  <span className="truncate font-semibold">{REGION_EMOJI[r]} {t.names.regions[r] ?? REGION_LABEL[r]}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-line">
                    <span
                      className="block h-full rounded-full transition-[width] duration-700 motion-reduce:transition-none"
                      style={{ width: `${(have / all.length) * 100}%`, background: regionColor(r) }}
                    />
                  </span>
                  <span className="tabular-nums text-xs font-bold text-ink-soft">{have}/{all.length}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* In season + Idea of the day */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.35fr_1fr]">
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-2">
            <h2 className="font-display text-2xl font-extrabold">{D.greatIn(monthName)}</h2>
            <Link href="/seasons" className="text-sm font-bold text-metro hover:underline">{D.allMonths}</Link>
          </div>
          <ul className="stagger grid grid-cols-1 gap-3 sm:grid-cols-2">
            {picks.map((s) => (
              <li key={s.id}>
                <Link href={`/explore?state=${s.id}`} className="press flex items-center gap-3 rounded-[20px] border border-line bg-card p-3.5 transition hover:border-metro">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl font-display text-sm font-extrabold" style={{ background: regionColor(s.region), color: regionInk(s.region) }}>
                    {s.code}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{stateName(t, s)} {visitedSet.has(s.id) ? <span title={D.visited}>🛂</span> : null}</span>
                    <span className="block truncate text-xs text-ink-soft">{s.tagline}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-2xl font-extrabold">{D.idea}</h2>
          {idea ? (
            <div className="overflow-hidden rounded-[20px] border border-line bg-card shadow-sm">
              <div className="p-5" style={{ background: regionColor(idea.region), color: regionInk(idea.region) }}>
                <p className="text-xs font-bold uppercase tracking-[0.14em] opacity-90">{REGION_EMOJI[idea.region]} {t.names.states[idea.stateId] ?? idea.stateName}</p>
                <p className="mt-1 font-display text-3xl font-extrabold">{atlasCityLabel(idea)}</p>
              </div>
              <div className="space-y-4 p-5">
                <p className="text-sm font-semibold leading-relaxed text-ink">{idea.blurb}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => bucket.toggle(idea.id)}
                    aria-pressed={bucket.has(idea.id)}
                    className="press rounded-xl border border-line bg-paper px-4 py-2 text-sm font-bold text-ink hover:border-metro"
                  >
                    {bucket.has(idea.id) ? D.saved : D.save}
                  </button>
                  {idea.live ? (
                    <Link href={`/plan?q=${encodeURIComponent(t.planQuery(CITY_INFO[idea.live as City].label))}`} className="press rounded-xl bg-metro px-4 py-2 text-sm font-bold text-white">
                      {D.planIt}
                    </Link>
                  ) : (
                    <Link href={`/explore?state=${idea.stateId}`} className="press rounded-xl bg-metro px-4 py-2 text-sm font-bold text-white">
                      {D.exploreState(t.names.states[idea.stateId] ?? idea.stateName)}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </section>
      </div>

      {/* All tools */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-extrabold">{D.everything}</h2>
        <ul className="stagger grid grid-cols-2 gap-3 md:grid-cols-4">
          {TOOLS.map((tool, i) => (
            <li key={tool.href}>
              <Link
                href={tool.href}
                className="press group flex h-full flex-col rounded-[20px] border border-line bg-card p-4 transition hover:border-metro"
              >
                <span aria-hidden className="text-2xl">{tool.emoji}</span>
                <span className="mt-2 font-display text-sm font-extrabold text-ink">{D.tools[i]?.title}</span>
                <span className="mt-0.5 text-xs text-ink-soft">{D.tools[i]?.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
