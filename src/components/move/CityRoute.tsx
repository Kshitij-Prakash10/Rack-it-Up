"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { City } from "@/lib/schemas";
import { CITY_INFO } from "@/lib/seed/cities";
import { intercityDestinations, intercityOptions } from "@/features/transport/intercity";
import { fieldLabel, inputCls } from "../LegPicker";
import { Card, buttonClass } from "../ui";
import { nextCityPair } from "./params";

type Copy = {
  from: string; to: string; intro: string; invalid: string; heading: string; verify: string;
  unavailable: string; try: string; local: string; train: string; check: string;
};

export const cityRouteCopy: Record<Locale, Copy> = {
  en: {
    from: "From city", to: "To city", intro: "Find train and bus operators for trips between cities.",
    invalid: "A city in this link is unavailable. Check both city selections.",
    heading: "Intercity options", verify: "Check the operator for fares, dates, and seat availability.",
    unavailable: "We don’t have operator options for this route yet.", try: "Routes from your origin", local: "Local rides in",
    train: "Train", check: "Check with",
  },
  hi: {
    from: "प्रस्थान शहर", to: "गंतव्य शहर", intro: "शहरों के बीच यात्रा के लिए ट्रेन और बस संचालक खोजें।",
    invalid: "इस लिंक का एक शहर उपलब्ध नहीं है। दोनों शहर जाँचें।",
    heading: "शहरों के बीच यात्रा के विकल्प", verify: "किराया, तारीख़ और सीटों की उपलब्धता संचालक से जाँचें।",
    unavailable: "इस मार्ग के लिए अभी संचालक विकल्प उपलब्ध नहीं हैं।", try: "प्रस्थान शहर से उपलब्ध मार्ग", local: "स्थानीय सवारी",
    train: "ट्रेन", check: "जानकारी देखें",
  },
  kn: {
    from: "ಹೊರಡುವ ನಗರ", to: "ತಲುಪುವ ನಗರ", intro: "ನಗರಗಳ ನಡುವಿನ ಪ್ರಯಾಣಕ್ಕೆ ರೈಲು ಮತ್ತು ಬಸ್ ಸೇವೆಗಳನ್ನು ಹುಡುಕಿ.",
    invalid: "ಈ ಲಿಂಕ್‌ನ ಒಂದು ನಗರ ಲಭ್ಯವಿಲ್ಲ. ಎರಡೂ ನಗರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.",
    heading: "ನಗರಗಳ ನಡುವಿನ ಆಯ್ಕೆಗಳು", verify: "ದರ, ದಿನಾಂಕ ಮತ್ತು ಆಸನ ಲಭ್ಯತೆಯನ್ನು ಸೇವಾದಾರರ ಬಳಿ ಪರಿಶೀಲಿಸಿ.",
    unavailable: "ಈ ಮಾರ್ಗಕ್ಕೆ ಇನ್ನೂ ಸೇವಾದಾರರ ಆಯ್ಕೆಗಳಿಲ್ಲ.", try: "ಹೊರಡುವ ನಗರದಿಂದ ಮಾರ್ಗಗಳು", local: "ಸ್ಥಳೀಯ ಪ್ರಯಾಣ",
    train: "ರೈಲು", check: "ಮಾಹಿತಿ ನೋಡಿ",
  },
  ta: {
    from: "புறப்படும் நகரம்", to: "சேரும் நகரம்", intro: "நகரங்களுக்கு இடையே ரயில் மற்றும் பேருந்து சேவைகளைக் கண்டறியுங்கள்.",
    invalid: "இந்த இணைப்பில் ஒரு நகரம் கிடைக்கவில்லை. இரு நகரங்களையும் சரிபார்க்கவும்.",
    heading: "நகரங்களுக்கு இடையேயான பயணம்", verify: "கட்டணம், தேதி மற்றும் இருக்கை இருப்பைச் சேவை நிறுவனத்திடம் சரிபார்க்கவும்.",
    unavailable: "இந்த வழித்தடத்திற்கான சேவைத் தகவல் இன்னும் கிடைக்கவில்லை.", try: "புறப்படும் நகரத்திலிருந்து வழித்தடங்கள்", local: "உள்ளூர் பயணம்",
    train: "ரயில்", check: "தகவலைப் பார்க்க",
  },
  te: {
    from: "బయలుదేరే నగరం", to: "చేరే నగరం", intro: "నగరాల మధ్య ప్రయాణానికి రైలు, బస్సు సేవలను కనుగొనండి.",
    invalid: "ఈ లింక్‌లో ఒక నగరం అందుబాటులో లేదు. రెండు ఎంపికలనూ తనిఖీ చేయండి.",
    heading: "నగరాల మధ్య ప్రయాణ ఎంపికలు", verify: "ఛార్జీలు, తేదీలు, సీట్ల లభ్యతను సేవాదారు వద్ద చూడండి.",
    unavailable: "ఈ మార్గానికి సేవాదారుల సమాచారం ఇంకా లేదు.", try: "బయలుదేరే నగరం నుంచి మార్గాలు", local: "స్థానిక ప్రయాణం",
    train: "రైలు", check: "వివరాలు చూడండి",
  },
  mr: {
    from: "प्रस्थानाचे शहर", to: "गंतव्याचे शहर", intro: "शहरांदरम्यान प्रवासासाठी रेल्वे आणि बस सेवा शोधा.",
    invalid: "या लिंकवरील एक शहर उपलब्ध नाही. दोन्ही शहरांची निवड तपासा.",
    heading: "शहरांदरम्यान प्रवासाचे पर्याय", verify: "भाडे, तारखा आणि आसनांची उपलब्धता सेवा पुरवठादाराकडे तपासा.",
    unavailable: "या मार्गासाठी सेवा पुरवठादारांची माहिती अजून उपलब्ध नाही.", try: "प्रस्थानाच्या शहरातून उपलब्ध मार्ग", local: "स्थानिक प्रवास",
    train: "रेल्वे", check: "माहिती पहा",
  },
};

function useCityNames() {
  const { t, locale } = useI18n();
  return { t, locale, name: (city: City) => t.names.cities[city] ?? CITY_INFO[city].label };
}

export function CityRoutePicker({ from, to, onChange }: {
  from: City; to: City; onChange: (from: City, to: City) => void;
}) {
  const { t, locale, name } = useCityNames();
  const c = cityRouteCopy[locale];
  const cities = [...City.options].sort((a, b) => name(a).localeCompare(name(b), locale));
  function citySelect(id: string, label: string, value: City, change: (value: City) => void) {
    return (
      <div className="min-w-0">
        <label htmlFor={id} className={fieldLabel}>{label}</label>
        <select id={id} className={inputCls} value={value} onChange={(event) => change(City.parse(event.target.value))}>
          {cities.map((city) => <option key={city} value={city}>{name(city)}</option>)}
        </select>
      </div>
    );
  }

  const suggested = from === to ? intercityDestinations(from) : [];

  return (
    <>
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2 sm:gap-4">
      {citySelect("move-from-city", c.from, from, (city) => onChange(...nextCityPair(from, to, { from: city })))}
      <button type="button" className="mb-1 grid size-10 place-items-center rounded-full border border-line bg-card text-ink hover:border-metro disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-metro" disabled={from === to} aria-label={`${t.common.swap} (${c.from} / ${c.to})`} onClick={() => onChange(to, from)}>⇄</button>
      {citySelect("move-to-city", c.to, to, (city) => onChange(...nextCityPair(from, to, { to: city })))}
    </div>
    {suggested.length ? (
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm text-ink-soft">{c.try}</p>
        {suggested.map((city) => (
          <button key={city} type="button" className={buttonClass("secondary", "sm")} onClick={() => onChange(from, city)}>{name(city)}</button>
        ))}
      </div>
    ) : null}
    </>
  );
}

export function IntercityResults({ from, to }: { from: City; to: City }) {
  const { t, locale, name } = useCityNames();
  const c = cityRouteCopy[locale];
  const options = intercityOptions(from, to);
  const suggestions = intercityDestinations(from);

  return (
    <Card className="space-y-4 rounded-[20px] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 pb-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-metro">{c.heading}</p>
          <h2 className="mt-0.5 text-2xl font-extrabold text-ink">
            {name(from)} <span aria-hidden className="text-metro">→</span> {name(to)}
          </h2>
        </div>
        <span className="rounded-full border border-line bg-paper px-3 py-1 text-xs font-semibold tabular-nums text-ink-soft">
          {options.length} {options.length === 1 ? "operator" : "operators"}
        </span>
      </div>

      <p role="status" className="rounded-xl bg-paper px-3.5 py-2.5 text-sm text-ink-soft">
        {options.length ? c.verify : c.unavailable}
      </p>

      {options.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {options.map((option) => (
            <li key={option.id} className="flex flex-col justify-between space-y-2 rounded-xl border border-line bg-paper p-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-metro-soft px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-metro">
                    {option.mode === "train" ? c.train : t.modes.bus}
                  </span>
                  {option.stations ? (
                    <span className="rounded-lg border border-line bg-card px-2 py-0.5 font-mono text-xs font-bold text-ink">
                      {option.stations[0]} → {option.stations[1]}
                    </span>
                  ) : null}
                </div>
                <h3 className="mt-2 text-lg font-bold text-ink">{option.name}</h3>
                {option.stations ? (
                  <p className="mt-0.5 text-sm text-ink-soft">
                    {name(from)} ({option.stations[0]}) → {name(to)} ({option.stations[1]})
                  </p>
                ) : null}
              </div>
              <a
                href={option.href}
                rel="noopener noreferrer"
                target="_blank"
                className="inline-flex items-center gap-1 pt-1 text-sm font-semibold text-metro underline underline-offset-4 hover:text-ink"
              >
                {c.check} {option.name} <span aria-hidden>↗</span>
              </a>
            </li>
          ))}
        </ul>
      ) : suggestions.length ? (
        <div>
          <p className="mb-2 text-sm font-semibold text-ink">{c.try}</p>
          <ul className="flex flex-wrap gap-2">
            {suggestions.map((city) => (
              <li key={city}>
                <Link className={buttonClass("secondary", "sm")} href={`/move?fromCity=${from}&toCity=${city}`}>
                  {name(city)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        {[from, to].map((city) => (
          <Link key={city} href={`/move?city=${city}`} className={buttonClass("secondary", "sm")}>
            {c.local} · {name(city)}
          </Link>
        ))}
      </div>
    </Card>
  );
}
