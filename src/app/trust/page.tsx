import type { Metadata } from "next";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { getMessages } from "@/i18n/server";
import { City } from "@/lib/schemas";
import { getLandmarks, getTariffs, hasTariffs } from "@/lib/seed/load";
import { EVAL_FIELDS, runParseEval } from "@/features/planner/parseEval";
import { Card, buttonClass } from "@/components/ui";
import { TRUST_COPY } from "@/components/trust/copy";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getMessages();
  const c = TRUST_COPY[locale];
  return { title: c.title, description: c.lede };
}

type FlowCopy = {
  flowTitle: string;
  flowSub: string;
  step1Title: string;
  step1Body: string;
  step2Title: string;
  step2Body: string;
  step3Title: string;
  step3Body: string;
  step4Title: string;
  step4Body: string;
  workedTitle: string;
  workedSub: string;
  workedRide: string;
  workedFareLabel: string;
  workedSplitLabel: string;
  workedCo2Label: string;
  workedSourceToggle: string;
  metricCities: string;
  metricLandmarks: string;
  metricSources: string;
  metricParser: string;
  evidenceTitle: string;
};

const FLOW_COPY: Record<Locale, FlowCopy> = {
  en: {
    flowTitle: "How a request becomes an auditable result",
    flowSub: "AI reads natural language; deterministic TypeScript computes every rupee, minute, gram of CO₂, and split.",
    step1Title: "1. Your request",
    step1Body: "Plain English, Hindi, or Hinglish — e.g. “Jaipur 2 days, ₹6,000, 2 people”.",
    step2Title: "2. AI interpreter",
    step2Body: "Extracts structured intent JSON. Validated with strict Zod schemas; invented numbers are rejected.",
    step3Title: "3. Deterministic TypeScript",
    step3Body: "Applies published meter tariffs, road-distance cache/OSRM, est. traffic, CO₂ factors, and Math.ceil splits.",
    step4Title: "4. Transparent output",
    step4Body: "Ranked rides & itineraries labelled “~₹ est.” with an openable formula breakdown.",
    workedTitle: "Worked calculation example (computed from tariff data)",
    workedSub: "6 km daytime auto-rickshaw in Bengaluru using the active tariff table:",
    workedRide: "Bengaluru Auto · 6 km",
    workedFareLabel: "Meter fare",
    workedSplitLabel: "Split (2 travellers)",
    workedCo2Label: "Estimated CO₂",
    workedSourceToggle: "Inspect published tariff & emission sources",
    metricCities: "Cities covered",
    metricLandmarks: "Mapped landmarks",
    metricSources: "Published sources",
    metricParser: "No-AI parser accuracy",
    evidenceTitle: "Per-field accuracy breakdown",
  },
  hi: {
    flowTitle: "आपका अनुरोध जाँचने योग्य नतीजे में कैसे बदलता है",
    flowSub: "AI भाषा समझता है; हर रुपया, मिनट, CO₂ ग्राम और बँटवारा TypeScript कोड निकालता है।",
    step1Title: "1. आपका अनुरोध",
    step1Body: "अंग्रेज़ी, हिंदी या हिंग्लिश में — जैसे “जयपुर 2 दिन, ₹6,000, 2 लोग”।",
    step2Title: "2. AI व्याख्या",
    step2Body: "तय JSON ढाँचे में इरादा निकालता है। सख्त Zod जाँच; मनगढ़ंत अंक हटा दिए जाते हैं।",
    step3Title: "3. निश्चित TypeScript कोड",
    step3Body: "प्रकाशित मीटर दरें, सड़क दूरी, अनुमानित ट्रैफ़िक, CO₂ कारक और Math.ceil बँटवारा लगाता है।",
    step4Title: "4. पारदर्शी नतीजा",
    step4Body: "“~₹ अनुमान” लेबल और खुलने वाले सूत्र के साथ रैंक किए गए विकल्प।",
    workedTitle: "गणना का उदाहरण (किराया तालिका से गणना)",
    workedSub: "बेंगलुरु में दिन के समय 6 किमी ऑटो-रिक्शा:",
    workedRide: "बेंगलुरु ऑटो · 6 किमी",
    workedFareLabel: "मीटर किराया",
    workedSplitLabel: "बँटवारा (2 यात्री)",
    workedCo2Label: "अनुमानित CO₂",
    workedSourceToggle: "प्रकाशित किराया और उत्सर्जन स्रोत देखें",
    metricCities: "शामिल शहर",
    metricLandmarks: "मैप की गई जगहें",
    metricSources: "प्रकाशित स्रोत",
    metricParser: "बिना-AI पार्सर सटीकता",
    evidenceTitle: "फ़ील्ड के अनुसार सटीकता",
  },
  kn: {
    flowTitle: "ವಿನಂತಿಯು ಪರಿಶೀಲಿಸಬಹುದಾದ ಫಲಿತಾಂಶವಾಗುವ ವಿಧಾನ",
    flowSub: "AI ಭಾಷೆಯನ್ನು ಓದುತ್ತದೆ; ಪ್ರತಿ ರೂಪಾಯಿ, ನಿಮಿಷ, CO₂ ಮತ್ತು ಹಂಚಿಕೆಯನ್ನು TypeScript ಲೆಕ್ಕಹಾಕುತ್ತದೆ.",
    step1Title: "1. ನಿಮ್ಮ ವಿನಂತಿ",
    step1Body: "ಇಂಗ್ಲಿಷ್, ಹಿಂದಿ ಅಥವಾ ಹಿಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಪ್ರಯಾಣದ ವಿವರ.",
    step2Title: "2. AI ವ್ಯಾಖ್ಯಾನ",
    step2Body: "ಕಟ್ಟುನಿಟ್ಟಾದ Zod ಸ್ಕೀಮಾದಲ್ಲಿ ಉದ್ದೇಶವನ್ನು ಪಡೆಯುತ್ತದೆ; ಕಲ್ಪಿತ ಸಂಖ್ಯೆಗಳನ್ನು ತಿರಸ್ಕರಿಸುತ್ತದೆ.",
    step3Title: "3. ನಿಖರ TypeScript ಗಣನೆ",
    step3Body: "ಪ್ರಕಟಿತ ಮೀಟರ್ ದರಗಳು, ರಸ್ತೆ ದೂರ, ಅಂದಾಜು ಟ್ರಾಫಿಕ್ ಮತ್ತು CO₂ ಅಂಶಗಳನ್ನು ಅನ್ವಯಿಸುತ್ತದೆ.",
    step4Title: "4. ಪಾರದರ್ಶಕ ಫಲಿತಾಂಶ",
    step4Body: "“~₹ ಅಂದಾಜು” ಲೇಬಲ್ ಮತ್ತು ತೆರೆಯಬಹುದಾದ ಲೆಕ್ಕಾಚಾರದೊಂದಿಗೆ ಫಲಿತಾಂಶ.",
    workedTitle: "ಲೆಕ್ಕಾಚಾರದ ಉದಾಹರಣೆ (ದರ ಪಟ್ಟಿಯಿಂದ ಲೆಕ್ಕಹಾಕಿದ್ದು)",
    workedSub: "ಬೆಂಗಳೂರಿನಲ್ಲಿ ಹಗಲು 6 ಕಿ.ಮೀ ಆಟೋ ಪ್ರಯಾಣ:",
    workedRide: "ಬೆಂಗಳೂರು ಆಟೋ · 6 ಕಿ.ಮೀ",
    workedFareLabel: "ಮೀಟರ್ ದರ",
    workedSplitLabel: "ಹಂಚಿಕೆ (2 ಪ್ರಯಾಣಿಕರು)",
    workedCo2Label: "ಅಂದಾಜು CO₂",
    workedSourceToggle: "ಪ್ರಕಟಿತ ದರ ಮತ್ತು CO₂ ಮೂಲಗಳನ್ನು ನೋಡಿ",
    metricCities: "ಒಳಗೊಂಡ ನಗರಗಳು",
    metricLandmarks: "ಗುರುತಿಸಿದ ಸ್ಥಳಗಳು",
    metricSources: "ಪ್ರಕಟಿತ ಮೂಲಗಳು",
    metricParser: "AI-ರಹಿತ ಪಾರ್ಸರ್ ನಿಖರತೆ",
    evidenceTitle: "ಕ್ಷೇತ್ರವಾರು ನಿಖರತೆ",
  },
  ta: {
    flowTitle: "கோரிக்கை எவ்வாறு சரிபார்க்கக்கூடிய முடிவாகிறது",
    flowSub: "AI மொழியைப் புரிகிறது; ஒவ்வொரு ரூபாய், நிமிடம், CO₂ மற்றும் பகிர்வையும் TypeScript கணக்கிடுகிறது.",
    step1Title: "1. உங்கள் கோரிக்கை",
    step1Body: "ஆங்கிலம், இந்தி அல்லது ஹிங்கிலிஷில் பயண விவரம்.",
    step2Title: "2. AI புரிதல்",
    step2Body: "கண்டிப்பான Zod திட்டத்தில் நோக்கத்தைப் பிரித்தெடுக்கிறது; கற்பனை எண்கள் நிராகரிக்கப்படும்.",
    step3Title: "3. துல்லிய TypeScript கணிதம்",
    step3Body: "வெளியிடப்பட்ட கட்டணங்கள், சாலை தூரம், மதிப்பீட்டு போக்குவரத்து, CO₂ காரணிகளைப் பயன்படுத்துகிறது.",
    step4Title: "4. வெளிப்படையான முடிவு",
    step4Body: "“~₹ மதிப்பீடு” லேபிள் மற்றும் திறக்கக்கூடிய கணக்கீட்டு விளக்கத்துடன்.",
    workedTitle: "கணக்கீட்டு எடுத்துக்காட்டு (கட்டண அட்டவணையிலிருந்து)",
    workedSub: "பெங்களூருவில் பகலில் 6 கி.மீ ஆட்டோ பயணம்:",
    workedRide: "பெங்களூரு ஆட்டோ · 6 கி.மீ",
    workedFareLabel: "மீட்டர் கட்டணம்",
    workedSplitLabel: "பகிர்வு (2 பயணிகள்)",
    workedCo2Label: "மதிப்பீட்டு CO₂",
    workedSourceToggle: "வெளியிடப்பட்ட கட்டண & CO₂ ஆதாரங்களைப் பார்",
    metricCities: "உள்ளடக்கிய நகரங்கள்",
    metricLandmarks: "வரைபட இடங்கள்",
    metricSources: "வெளியிடப்பட்ட ஆதாரங்கள்",
    metricParser: "AI-இல்லா பாகுபடுத்தி துல்லியம்",
    evidenceTitle: "புலம் வாரியான துல்லியம்",
  },
  te: {
    flowTitle: "అభ్యర్థన తనిఖీ చేయగల ఫలితంగా ఎలా మారుతుంది",
    flowSub: "AI భాషను చదువుతుంది; ప్రతి రూపాయి, నిమిషం, CO₂ మరియు విభజనను TypeScript లెక్కిస్తుంది.",
    step1Title: "1. మీ అభ్యర్థన",
    step1Body: "ఇంగ్లీష్, హిందీ లేదా హింగ్లిష్‌లో మీ ప్రయాణ వివరాలు.",
    step2Title: "2. AI విశ్లేషణ",
    step2Body: "కఠినమైన Zod స్కీమాతో ఉద్దేశ్యాన్ని సంగ్రహిస్తుంది; కల్పిత సంఖ్యలను తిరస్కరిస్తుంది.",
    step3Title: "3. ఖచ్చితమైన TypeScript గణన",
    step3Body: "ప్రచురించిన మీటర్ ఛార్జీలు, రోడ్డు దూరం, అంచనా ట్రాఫిక్ మరియు CO₂ కారకాలను వర్తిస్తుంది.",
    step4Title: "4. పారదర్శక ఫలితం",
    step4Body: "“~₹ అంచనా” లేబుల్ మరియు తెరవగల సూత్ర వివరణతో ఫలితాలు.",
    workedTitle: "లెక్కింపు ఉదాహరణ (ఛార్జీల పట్టిక నుండి)",
    workedSub: "బెంగళూరులో పగలు 6 కి.మీ ఆటో ప్రయాణం:",
    workedRide: "బెంగళూరు ఆటో · 6 కి.మీ",
    workedFareLabel: "మీటర్ ఛార్జీ",
    workedSplitLabel: "విభజన (2 ప్రయాణికులు)",
    workedCo2Label: "అంచనా CO₂",
    workedSourceToggle: "ప్రచురించిన ఛార్జీ మరియు CO₂ మూలాలను చూడండి",
    metricCities: "కవర్ చేసిన నగరాలు",
    metricLandmarks: "మ్యాప్ చేసిన స్థలాలు",
    metricSources: "ప్రచురించిన మూలాలు",
    metricParser: "AI-రహిత పార్సర్ ఖచ్చితత్వం",
    evidenceTitle: "ఫీల్డ్ వారీగా ఖచ్చితత్వం",
  },
  mr: {
    flowTitle: "विनंती तपासता येण्याजोग्या निकालात कशी बदलते",
    flowSub: "AI भाषा वाचते; प्रत्येक रुपया, मिनिट, CO₂ आणि विभागणी TypeScript कोड मोजतो.",
    step1Title: "1. तुमची विनंती",
    step1Body: "इंग्रजी, हिंदी किंवा हिंग्लिशमध्ये तुमचा प्रवास तपशील.",
    step2Title: "2. AI अर्थ लावणे",
    step2Body: "कठोर Zod स्कीमामध्ये उद्देश काढते; कल्पित आकडे नाकारले जातात.",
    step3Title: "3. निश्चित TypeScript गणित",
    step3Body: "प्रकाशित मीटर दर, रस्ता अंतर, अंदाजे वाहतूक आणि CO₂ घटक लागू करते.",
    step4Title: "4. पारदर्शक निकाल",
    step4Body: "“~₹ अंदाज” लेबल आणि उघडता येणाऱ्या सूत्रासह क्रमवारी.",
    workedTitle: "गणनेचे उदाहरण (दरपत्रकावरून मोजलेले)",
    workedSub: "बेंगळुरूमध्ये दिवसा 6 किमी ऑटो प्रवास:",
    workedRide: "बेंगळुरू ऑटो · 6 किमी",
    workedFareLabel: "मीटर भाडे",
    workedSplitLabel: "विभागणी (2 प्रवासी)",
    workedCo2Label: "अंदाजे CO₂",
    workedSourceToggle: "प्रकाशित दर आणि CO₂ स्रोत पहा",
    metricCities: "समाविष्ट शहरे",
    metricLandmarks: "नकाशातील ठिकाणे",
    metricSources: "प्रकाशित स्रोत",
    metricParser: "विना-AI पार्सर अचूकता",
    evidenceTitle: "फील्डनुसार अचूकता",
  },
};

const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 1000) / 10}%` : "—");
const show = (v: unknown) => (v === null || v === undefined ? "—" : typeof v === "string" ? v : JSON.stringify(v));

/** What code decides, what AI does, how well the parser scores, and what happens when something fails. */
export default async function TrustPage() {
  const { locale } = await getMessages();
  const c = TRUST_COPY[locale];
  const f = FLOW_COPY[locale];
  const r = runParseEval();
  const cities = City.options;
  const priced = cities.filter(hasTariffs).length;
  const landmarks = cities.reduce((n, city) => n + getLandmarks(city).length, 0);
  const allSources = new Map<string, { id: string; title: string; publisher: string; url: string | null }>();
  for (const city of cities) {
    for (const s of getTariffs(city).sources) {
      if (!allSources.has(s.id)) allSources.set(s.id, s);
    }
  }
  const sources = allSources.size;

  // Live worked example computed directly from the active Bengaluru tariff JSON.
  const blr = getTariffs("bengaluru");
  const sampleKm = 6;
  const extraKm = Math.max(0, sampleKm - blr.auto.baseKm);
  const sampleFare = Math.round(blr.auto.baseFareInr + extraKm * blr.auto.perKmInr);
  const sampleSplit2 = Math.ceil(sampleFare / 2);
  const autoCo2PerPkm = blr.co2.factors.auto.value;
  const sampleCo2 = Math.round(sampleKm * autoCo2PerPkm);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Finals Judge-Ready Hero */}
      <header className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#0e0b22] via-[#211548] to-[#0f383a] p-6 text-on-night sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#5324c4]/30 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 left-8 h-64 w-64 rounded-full bg-[#00b894]/25 blur-3xl" />
        <div className="relative space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-auto">{c.kicker}</p>
          <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">
            {c.heading} <span className="text-auto">{c.headingEm}</span>
          </h1>
          <p className="max-w-2xl text-sm text-white/85 sm:text-base">{c.lede}</p>

          <dl className="grid grid-cols-2 gap-3 pt-2 tabular-nums sm:grid-cols-4">
            {[
              { value: `${cities.length}`, label: f.metricCities },
              { value: `${landmarks}`, label: f.metricLandmarks },
              { value: `${sources}`, label: f.metricSources },
              { value: pct(r.correct, r.checks), label: f.metricParser },
            ].map((m) => (
              <div key={m.label} className="rounded-xl bg-white/10 p-3.5 ring-1 ring-white/15 backdrop-blur-sm">
                <dd className="font-display text-2xl font-extrabold text-white sm:text-3xl">{m.value}</dd>
                <dt className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-white/75">{m.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </header>

      {/* Visual Architecture Flow Diagram: AI interprets -> Deterministic TypeScript calculates */}
      <Card className="rounded-[20px] p-5 sm:p-6">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-extrabold">{f.flowTitle}</h2>
          <p className="text-sm text-ink-soft">{f.flowSub}</p>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-4">
          {[
            { title: f.step1Title, body: f.step1Body, tone: "border-line bg-paper", badge: "💬" },
            { title: f.step2Title, body: f.step2Body, tone: "border-metro/35 bg-metro-soft", badge: "✦" },
            { title: f.step3Title, body: f.step3Body, tone: "border-leaf/35 bg-leaf-soft", badge: "🧮" },
            { title: f.step4Title, body: f.step4Body, tone: "border-auto-deep/35 bg-auto/15", badge: "✓" },
          ].map((step, i) => (
            <div key={step.title} className="relative flex flex-col">
              <div className={`flex h-full flex-col rounded-[20px] border p-4 ${step.tone}`}>
                <span aria-hidden className="text-xl">{step.badge}</span>
                <h3 className="mt-2 font-display text-sm font-extrabold text-ink">{step.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">{step.body}</p>
              </div>
              {i < 3 ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="mx-auto my-1 h-5 w-5 rotate-90 text-ink-soft md:hidden"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              ) : null}
            </div>
          ))}
        </div>

        {/* Classic Code vs AI contract */}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-[20px] border border-leaf/30 bg-paper p-4">
            <h3 className="font-display text-base font-extrabold text-leaf">✓ {c.codeTitle}</h3>
            <ul className="mt-2.5 space-y-1.5 text-sm">
              {c.code.map((line) => (
                <li key={line} className="flex gap-2">
                  <span aria-hidden className="text-leaf">✓</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[20px] border border-metro/30 bg-paper p-4">
            <h3 className="font-display text-base font-extrabold text-metro">✦ {c.aiTitle}</h3>
            <ul className="mt-2.5 space-y-1.5 text-sm">
              {c.ai.map((line) => (
                <li key={line} className="flex gap-2">
                  <span aria-hidden className="text-metro">✦</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <Link href="/move" className={`${buttonClass("secondary", "sm")} mt-4 rounded-xl`}>{c.tryIt} →</Link>
      </Card>

      {/* Concise Worked Calculation Example (computed from bengaluru/tariffs.json) */}
      <Card className="rounded-[20px] p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-extrabold">📐 {f.workedTitle}</h2>
            <p className="mt-1 text-sm text-ink-soft">{f.workedSub}</p>
          </div>
          <span className="rounded-xl bg-paper px-3 py-1 text-xs font-bold text-ink ring-1 ring-line">
            {f.workedRide}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3 tabular-nums">
          <div className="rounded-xl border border-line bg-paper p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">{f.workedFareLabel}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-ink">~₹{sampleFare} est.</p>
            <p className="mt-1 font-mono text-xs text-ink-soft">
              ₹{blr.auto.baseFareInr} ({blr.auto.baseKm} km) + {extraKm} km × ₹{blr.auto.perKmInr}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-paper p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">{f.workedSplitLabel}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-metro">~₹{sampleSplit2} est.</p>
            <p className="mt-1 font-mono text-xs text-ink-soft">
              Math.ceil(₹{sampleFare} ÷ 2)
            </p>
          </div>
          <div className="rounded-xl border border-line bg-paper p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">{f.workedCo2Label}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-leaf">{sampleCo2} g CO₂</p>
            <p className="mt-1 font-mono text-xs text-ink-soft">
              {sampleKm} km × {autoCo2PerPkm} g/pkm
            </p>
          </div>
        </div>

        <details className="mt-4 rounded-xl border border-line bg-paper p-3.5">
          <summary className="cursor-pointer text-sm font-bold text-metro">
            {f.workedSourceToggle} ({allSources.size})
          </summary>
          <ul className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
            {[...allSources.values()].slice(0, 14).map((s) => (
              <li key={s.id} className="rounded-lg bg-card p-2.5 ring-1 ring-line">
                <p className="font-bold text-ink">{s.publisher}</p>
                {s.url ? (
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 block text-metro underline-offset-2 hover:underline"
                  >
                    {s.title} ↗
                  </a>
                ) : (
                  <p className="mt-0.5 text-ink-soft">{s.title}</p>
                )}
              </li>
            ))}
          </ul>
        </details>
      </Card>

      {/* Measured Parser Results */}
      <Card className="rounded-[20px] p-5 sm:p-6">
        <h2 className="font-display text-xl font-extrabold">📏 {c.evalTitle}</h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-soft">{c.evalLede(r.cases, r.written)}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 tabular-nums">
          <div className="rounded-[20px] bg-night p-5 text-on-night">
            <p className="font-display text-4xl font-extrabold text-auto">{pct(r.correct, r.checks)}</p>
            <p className="mt-1 text-sm text-on-night/80">{r.correct}/{r.checks} {c.fields}</p>
          </div>
          <div className="rounded-[20px] bg-night p-5 text-on-night">
            <p className="font-display text-4xl font-extrabold text-auto">{r.fullyCorrect}/{r.cases}</p>
            <p className="mt-1 text-sm text-on-night/80">{c.messages}</p>
          </div>
        </div>

        <p className="mt-5 text-xs font-bold uppercase tracking-[0.12em] text-ink-soft">{f.evidenceTitle}</p>
        <ul className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 tabular-nums">
          {EVAL_FIELDS.filter((field) => r.fields[field].checks > 0).map((field) => {
            const { correct, checks } = r.fields[field];
            const ratio = checks ? Math.round((correct / checks) * 100) : 0;
            return (
              <li key={field} className="rounded-xl border border-line bg-paper p-3 text-sm">
                <p className="text-xs font-semibold text-ink-soft">{c.fieldNames[field]}</p>
                <p className="mt-0.5 font-bold text-ink">
                  {correct}/{checks} <span className="font-normal text-ink-soft">· {pct(correct, checks)}</span>
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                  <div className="h-full rounded-full bg-leaf" style={{ width: `${ratio}%` }} />
                </div>
              </li>
            );
          })}
        </ul>

        {r.misses.length ? (
          <details className="mt-4 rounded-xl border border-line bg-paper p-3.5">
            <summary className="cursor-pointer text-sm font-bold text-metro">{c.missesTitle} ({r.misses.length})</summary>
            <ul className="mt-3 space-y-2 text-sm">
              {r.misses.map((m) => (
                <li key={`${m.text}-${m.field}`} className="rounded-lg bg-card p-2.5 ring-1 ring-line">
                  <span className="font-semibold">“{m.text}”</span>
                  <br />
                  <span className="text-xs text-ink-soft">{c.missLine(c.fieldNames[m.field], show(m.got), show(m.expected))}</span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
        <p className="mt-3 text-xs text-ink-soft">{c.evalNote}</p>
      </Card>

      {/* Fallback, Data Coverage, Labels, Privacy */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="rounded-[20px] p-5 sm:p-6">
          <h2 className="font-display text-xl font-extrabold">🛟 {c.fallbackTitle}</h2>
          <ol className="mt-3 space-y-3">
            {c.fallback.map((fb) => (
              <li key={fb.title} className="border-l-4 border-auto pl-3">
                <p className="font-bold text-ink">{fb.title}</p>
                <p className="text-sm text-ink-soft">{fb.body}</p>
              </li>
            ))}
          </ol>
          <a href="/api/health" className="mt-4 inline-block text-sm font-bold text-metro underline underline-offset-4">{c.health} ↗</a>
        </Card>

        <Card className="rounded-[20px] p-5 sm:p-6">
          <h2 className="font-display text-xl font-extrabold">📚 {c.dataTitle}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {c.data(cities.length, priced, landmarks, sources).map((line) => (
              <li key={line} className="flex gap-2"><span aria-hidden className="text-metro">•</span><span>{line}</span></li>
            ))}
          </ul>
        </Card>

        <Card className="rounded-[20px] p-5 sm:p-6">
          <h2 className="font-display text-xl font-extrabold">🏷️ {c.labelsTitle}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {c.labels.map((line) => (
              <li key={line} className="flex gap-2"><span aria-hidden className="text-leaf">•</span><span>{line}</span></li>
            ))}
          </ul>
        </Card>

        <Card className="rounded-[20px] p-5 sm:p-6">
          <h2 className="font-display text-xl font-extrabold">🔒 {c.privacyTitle}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {c.privacy.map((line) => (
              <li key={line} className="flex gap-2"><span aria-hidden className="text-metro">•</span><span>{line}</span></li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
