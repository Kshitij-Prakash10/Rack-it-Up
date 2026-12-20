"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import type { AtlasState } from "@/features/explore/atlas";
import { passportBadges } from "@/features/explore/passport";
import { REGION_LABEL, REGIONS } from "@/features/explore/shared";
import type { City } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";
import type { Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { cityName, stateName } from "@/i18n/names";
import { regionColor, regionInk, REGION_EMOJI } from "../explore/regionStyle";
import { isString, isStringArray, useBucket, useStored } from "../explore/useStored";
import { confetti } from "../motion/confetti";
import { useSession } from "../site/SessionProvider";

const EMPTY: string[] = [];

type JournalCopy = {
  journalTag: string;
  holderLabel: string;
  guestHolder: string;
  homeLabel: string;
  progressLabel: string;
  legendVisited: string;
  legendSaved: string;
  savedCount: (n: number) => string;
  savedOnState: (n: number) => string;
  exploreBucket: string;
};

const JOURNAL_COPY: Record<Locale, JournalCopy> = {
  en: {
    journalTag: "SmartJourney Travel Journal · Personal App Log",
    holderLabel: "Traveller",
    guestHolder: "Guest traveller",
    homeLabel: "Home base",
    progressLabel: "Visited states & UTs",
    legendVisited: "Visited (stamped)",
    legendSaved: "Saved to visit (bucket list)",
    savedCount: (n) => `${n} saved`,
    savedOnState: (n) => `${n} saved`,
    exploreBucket: "View bucket list",
  },
  hi: {
    journalTag: "SmartJourney ट्रैवल जर्नल · व्यक्तिगत ऐप लॉग",
    holderLabel: "यात्री",
    guestHolder: "अतिथि यात्री",
    homeLabel: "गृह शहर",
    progressLabel: "देखे गए राज्य और केंद्रशासित प्रदेश",
    legendVisited: "देखा गया (स्टैम्प)",
    legendSaved: "जाने के लिए सहेजा (बकेट लिस्ट)",
    savedCount: (n) => `${n} सहेजे गए`,
    savedOnState: (n) => `${n} सहेजे`,
    exploreBucket: "बकेट लिस्ट देखें",
  },
  kn: {
    journalTag: "SmartJourney ಪ್ರಯಾಣ ಜರ್ನಲ್ · ವೈಯಕ್ತಿಕ ಆ್ಯಪ್ ದಾಖಲೆ",
    holderLabel: "ಪ್ರಯಾಣಿಕ",
    guestHolder: "ಅತಿಥಿ ಪ್ರಯಾಣಿಕ",
    homeLabel: "ತವರು ನಗರ",
    progressLabel: "ಭೇಟಿ ನೀಡಿದ ರಾಜ್ಯಗಳು ಮತ್ತು ಕೇಂದ್ರಾಡಳಿತ ಪ್ರದೇಶಗಳು",
    legendVisited: "ಭೇಟಿ ನೀಡಿದೆ (ಸ್ಟ್ಯಾಂಪ್)",
    legendSaved: "ಭೇಟಿಗಾಗಿ ಉಳಿಸಲಾಗಿದೆ (ಬಕೆಟ್ ಪಟ್ಟಿ)",
    savedCount: (n) => `${n} ಉಳಿಸಲಾಗಿದೆ`,
    savedOnState: (n) => `${n} ಉಳಿಸಲಾಗಿದೆ`,
    exploreBucket: "ಬಕೆಟ್ ಪಟ್ಟಿ ನೋಡಿ",
  },
  ta: {
    journalTag: "SmartJourney பயணக் குறிப்பேடு · தனிப்பட்ட செயலி பதிவு",
    holderLabel: "பயணி",
    guestHolder: "விருந்தினர் பயணி",
    homeLabel: "சொந்த நகரம்",
    progressLabel: "பார்வையிட்ட மாநிலங்கள் & யூனியன் பிரதேசங்கள்",
    legendVisited: "பார்வையிட்டது (முத்திரை)",
    legendSaved: "செல்ல சேமித்தது (பட்டியல்)",
    savedCount: (n) => `${n} சேமித்தது`,
    savedOnState: (n) => `${n} சேமித்தது`,
    exploreBucket: "பட்டியலைப் பார்",
  },
  te: {
    journalTag: "SmartJourney ట్రావెల్ జర్నల్ · వ్యక్తిగత యాప్ లాగ్",
    holderLabel: "ప్రయాణికుడు",
    guestHolder: "అతిథి ప్రయాణికుడు",
    homeLabel: "స్వస్థలం",
    progressLabel: "సందర్శించిన రాష్ట్రాలు & కేంద్రపాలిత ప్రాంతాలు",
    legendVisited: "సందర్శించింది (స్టాంప్)",
    legendSaved: "వెళ్లడానికి సేవ్ చేసింది (బకెట్ లిస్ట్)",
    savedCount: (n) => `${n} సేవ్ చేయబడింది`,
    savedOnState: (n) => `${n} సేవ్`,
    exploreBucket: "బకెట్ జాబితా చూడండి",
  },
  mr: {
    journalTag: "SmartJourney प्रवास जर्नल · वैयक्तिक अ‍ॅप नोंद",
    holderLabel: "प्रवासी",
    guestHolder: "अतिथी प्रवासी",
    homeLabel: "मूळ शहर",
    progressLabel: "भेट दिलेली राज्ये व केंद्रशासित प्रदेश",
    legendVisited: "भेट दिली (स्टॅम्प)",
    legendSaved: "जाण्यासाठी जतन (बकेट लिस्ट)",
    savedCount: (n) => `${n} जतन`,
    savedOnState: (n) => `${n} जतन`,
    exploreBucket: "बकेट लिस्ट पहा",
  },
};

export function Passport({ states }: { states: AtlasState[] }) {
  const [visited, setVisited] = useStored<string[]>("sj_visited", EMPTY, isStringArray);
  const [home] = useStored<string>("sj_home_city", "", isString);
  const bucket = useBucket();
  const [copied, setCopied] = useState(false);
  const [justStamped, setJustStamped] = useState<string | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const { me } = useSession();
  const { locale, t } = useI18n();
  const P = t.passport;
  const J = JOURNAL_COPY[locale];

  const visitedSet = new Set(visited);
  const badges = passportBadges(states, visited);
  const earned = badges.filter((b) => b.earned).length;

  // Map bucket-list destination IDs ("state-id/city-slug") to counts per state so Saved vs Visited is crystal clear.
  const savedByState = useMemo(() => {
    const map = new Map<string, number>();
    for (const id of bucket.ids) {
      const stateId = id.split("/")[0];
      if (stateId) map.set(stateId, (map.get(stateId) ?? 0) + 1);
    }
    return map;
  }, [bucket.ids]);

  function toggle(id: string) {
    const before = passportBadges(states, visited).filter((b) => b.earned).length;
    const wasVisited = visitedSet.has(id);
    const next = wasVisited ? visited.filter((x) => x !== id) : [...visited, id];
    setVisited(next);
    setJustStamped(wasVisited ? null : id);
    if (passportBadges(states, next).filter((b) => b.earned).length > before) confetti(host.current, 36);
  }

  async function share() {
    const text = P.share(visitedSet.size, states.length, earned);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const pct = states.length ? Math.round((visitedSet.size / states.length) * 100) : 0;
  const holderName = me?.user?.displayName ?? me?.user?.username ?? J.guestHolder;
  const homeLabel = home && CITY_INFO[home as City] ? cityName(t, home, CITY_INFO[home as City].label) : null;

  return (
    <div ref={host} className="relative space-y-8">
      {/* Compact personalised travel-journal cover (clearly app-styled, never an official ID) */}
      <header className="relative overflow-hidden rounded-[20px] border border-white/15 bg-gradient-to-br from-[#120d26] via-[#23174c] to-[#113b3d] p-6 text-on-night shadow-[0_24px_60px_-32px_rgba(14,11,34,0.7)] sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-auto/15 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-auto ring-1 ring-white/15">
              <span aria-hidden>🧭</span>
              <span>{J.journalTag}</span>
            </div>

            <div>
              <h1 className="font-display text-3xl font-extrabold leading-tight sm:text-5xl">
                {P.title} <span className="text-auto">{P.titleEm}</span>
              </h1>
              <p className="mt-2 max-w-lg text-sm text-white/85">
                {P.lede}{me?.signedIn ? P.savedAccount : P.savedDevice}
              </p>
            </div>

            <dl className="flex flex-wrap gap-3 text-xs">
              <div className="rounded-xl bg-white/10 px-3 py-2 ring-1 ring-white/15">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-white/65">{J.holderLabel}</dt>
                <dd className="mt-0.5 font-display text-sm font-extrabold text-white">{holderName}</dd>
              </div>
              {homeLabel ? (
                <div className="rounded-xl bg-white/10 px-3 py-2 ring-1 ring-white/15">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-white/65">{J.homeLabel}</dt>
                  <dd className="mt-0.5 font-display text-sm font-extrabold text-white">{homeLabel}</dd>
                </div>
              ) : null}
            </dl>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={share} className="press rounded-xl bg-auto px-4 py-2 text-sm font-extrabold text-on-auto">
                {copied ? P.copied : P.copy}
              </button>
              <Link href="/explore?tab=bucket" className="press rounded-xl bg-white/10 px-4 py-2 text-sm font-bold text-white ring-1 ring-white/25 hover:bg-white/20">
                {J.exploreBucket} ({bucket.ids.length})
              </Link>
              {visitedSet.size ? (
                <button type="button" onClick={() => setVisited([])} className="press rounded-xl bg-white/10 px-4 py-2 text-sm font-bold text-white/85 ring-1 ring-white/20 hover:bg-white/20">
                  {P.reset}
                </button>
              ) : null}
            </div>
          </div>

          <div className="space-y-3 rounded-[20px] bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-sm">
            <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
              {[
                { n: visitedSet.size, l: P.ofVisited(states.length) },
                { n: `${pct}%`, l: P.ofIndia },
                { n: earned, l: P.ofBadges(badges.length) },
              ].map((x) => (
                <div key={x.l} className="rounded-xl bg-black/20 p-3">
                  <p className="font-display text-2xl font-extrabold text-white sm:text-3xl">{x.n}</p>
                  <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/75">{x.l}</p>
                </div>
              ))}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-white/85 tabular-nums">
                <span>{J.progressLabel}</span>
                <span>{visitedSet.size}/{states.length}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={visitedSet.size} aria-valuemin={0} aria-valuemax={states.length} aria-label={J.progressLabel}>
                <div
                  className="h-full rounded-full bg-gradient-to-r from-auto via-[#e0569b] to-[#6ee0a4] transition-[width] duration-700 motion-reduce:transition-none"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Clear distinction between Visited (stamped) and Saved (bucket list) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-line bg-card px-4 py-3 text-xs font-semibold">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2 text-ink">
            <span aria-hidden className="inline-block h-3.5 w-3.5 rounded-full border-2 border-ink bg-metro" />
            <span>{J.legendVisited}: <strong className="tabular-nums">{visitedSet.size}</strong></span>
          </span>
          <span className="inline-flex items-center gap-2 text-ink">
            <span aria-hidden className="inline-block h-3.5 w-3.5 rounded-full bg-[#c7387f]" />
            <span>{J.legendSaved}: <strong className="tabular-nums">{savedByState.size}</strong></span>
          </span>
        </div>
        <span className="text-ink-soft">{P.tap}</span>
      </div>

      {/* State stamp pages grouped by region */}
      {REGIONS.map((r) => {
        const list = states.filter((s) => s.region === r);
        const have = list.filter((s) => visitedSet.has(s.id)).length;
        return (
          <section key={r} className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
              <span aria-hidden>{REGION_EMOJI[r]}</span>
              <span>{t.names.regions[r] ?? REGION_LABEL[r]}</span>
              <span className="rounded-xl bg-card px-2.5 py-0.5 text-xs font-bold tabular-nums text-ink-soft ring-1 ring-line">
                {have}/{list.length}
              </span>
            </h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {list.map((s) => {
                const on = visitedSet.has(s.id);
                const savedCount = savedByState.get(s.id) ?? 0;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(s.id)}
                      className={`press relative flex h-32 w-full flex-col justify-between overflow-hidden rounded-[20px] border-2 p-3.5 text-left transition ${
                        on
                          ? "border-ink shadow-sm"
                          : savedCount > 0
                            ? "border-[#c7387f]/55 bg-card hover:border-ink"
                            : "border-dashed border-line bg-card hover:border-ink"
                      }`}
                      style={on ? { background: regionColor(s.region), color: regionInk(s.region) } : undefined}
                    >
                      <div className="relative z-10 space-y-1">
                        <span className="block font-display text-sm font-extrabold leading-tight">{stateName(t, s)}</span>
                        {savedCount > 0 ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                              on ? "bg-black/20 text-current" : "bg-[#c7387f]/15 text-[#c7387f]"
                            }`}
                          >
                            <span aria-hidden>♥</span> {J.savedOnState(savedCount)}
                          </span>
                        ) : null}
                      </div>

                      <span className={`relative z-10 text-[11px] font-bold ${on ? "opacity-90" : "text-ink-soft"}`}>
                        {on ? `✓ ${P.visited}` : P.tap}
                      </span>

                      {on ? (
                        <span
                          aria-hidden
                          key={justStamped === s.id ? "fresh" : "old"}
                          className={`absolute -right-2 bottom-1 grid h-16 w-16 place-items-center rounded-full border-[3px] border-dashed border-current font-display text-base font-extrabold opacity-90 ${
                            justStamped === s.id ? "sj-stamp" : "-rotate-12"
                          }`}
                        >
                          {s.code}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {/* Achievements / Badges */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-extrabold">{P.badges}</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {badges.map((b) => (
            <li
              key={b.id}
              className={`flex items-center gap-3.5 rounded-[20px] border p-4 transition ${
                b.earned ? "border-metro bg-card shadow-sm" : "border-line bg-card/70"
              }`}
            >
              <span
                aria-hidden
                className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-2xl ${
                  b.earned ? "bg-auto text-on-auto" : "bg-paper grayscale opacity-70"
                }`}
              >
                {b.emoji}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-sm font-extrabold">
                  {P.badge[b.id]?.title || b.title}{" "}
                  {b.earned ? <span className="text-leaf">✓</span> : null}
                </span>
                <span className="mt-0.5 block text-xs text-ink-soft">
                  {P.badge[b.id]?.desc || (b.id.startsWith("region-") ? P.regionDesc(t.names.regions[b.id.slice(7)] ?? b.id.slice(7), b.need) : b.desc)}
                </span>
                <span className="mt-2 flex items-center gap-2">
                  <span className="block h-1.5 flex-1 overflow-hidden rounded-full bg-line" aria-label={P.progress(b.have, b.need)}>
                    <span
                      className="block h-full rounded-full bg-metro transition-[width] duration-500 motion-reduce:transition-none"
                      style={{ width: `${(b.have / b.need) * 100}%` }}
                    />
                  </span>
                  <span className="text-[11px] font-bold tabular-nums text-ink-soft">
                    {b.have}/{b.need}
                  </span>
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
