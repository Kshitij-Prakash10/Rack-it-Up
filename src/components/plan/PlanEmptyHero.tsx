"use client";

import type { Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { Card } from "../ui";

interface SampleTrip {
  id: string;
  tag: string;
  title: string;
  meta: string;
  prompt: string;
}

const SAMPLES: Record<Locale, { heading: string; calcTitle: string; calcs: [string, string, string]; trips: SampleTrip[] }> = {
  en: {
    heading: "Try a curated trip",
    calcTitle: "What the planner calculates for you",
    calcs: [
      "Day-by-day stops matched to city landmarks & time slots",
      "Door-to-door transport modes, travel minutes & ~₹ est. fares",
      "Budget fit, savings vs taking cabs & CO₂ comparison",
    ],
    trips: [
      {
        id: "blr-night",
        tag: "Bengaluru · 2 days · Night-safe",
        title: "Airport to Indiranagar + city highlights",
        meta: "₹3,000 budget · 10 pm arrival",
        prompt: "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye",
      },
      {
        id: "jai-heritage",
        tag: "Jaipur · 2 days · Budget",
        title: "Forts, bazaars & local food trail",
        meta: "₹2,500 budget · 2 travellers",
        prompt: "Jaipur 2 days for 2 people, budget 2500, forts, heritage and local food, cheapest rides",
      },
      {
        id: "del-metro",
        tag: "Delhi · 1 day · Fastest",
        title: "Old Delhi to India Gate by Metro",
        meta: "₹1,200 budget · 9 am start",
        prompt: "Delhi 1 day starting 9 am, Old Delhi food, monuments and India Gate, budget 1200, fastest",
      },
    ],
  },
  hi: {
    heading: "तैयार यात्राएँ आज़माएँ",
    calcTitle: "प्लानर आपके लिए क्या जोड़ता है",
    calcs: [
      "शहर की जगहों और समय के अनुसार दिन-प्रतिदिन की सूची",
      "हर चरण का साधन, यात्रा समय और ~₹ अनुमानित किराया",
      "बजट मिलान, कैब के मुक़ाबले बचत और CO₂ तुलना",
    ],
    trips: [
      {
        id: "blr-night",
        tag: "बेंगलुरु · 2 दिन · सुरक्षित",
        title: "एयरपोर्ट से इंदिरानगर + शहर दर्शन",
        meta: "₹3,000 बजट · रात 10 बजे",
        prompt: "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye",
      },
      {
        id: "jai-heritage",
        tag: "जयपुर · 2 दिन · बजट",
        title: "किले, बाज़ार और स्थानीय खाना",
        meta: "₹2,500 बजट · 2 यात्री",
        prompt: "Jaipur 2 days for 2 people, budget 2500, forts, heritage and local food, cheapest rides",
      },
      {
        id: "del-metro",
        tag: "दिल्ली · 1 दिन · सबसे तेज़",
        title: "पुरानी दिल्ली से इंडिया गेट मेट्रो से",
        meta: "₹1,200 बजट · सुबह 9 बजे",
        prompt: "Delhi 1 day starting 9 am, Old Delhi food, monuments and India Gate, budget 1200, fastest",
      },
    ],
  },
  kn: {
    heading: "ಮಾದರಿ ಪ್ರವಾಸಗಳನ್ನು ಪ್ರಯತ್ನಿಸಿ",
    calcTitle: "ಪ್ಲಾನರ್ ನಿಮಗಾಗಿ ಏನು ಲೆಕ್ಕ ಹಾಕುತ್ತದೆ",
    calcs: [
      "ನಗರದ ಸ್ಥಳಗಳು ಮತ್ತು ಸಮಯಕ್ಕೆ ತಕ್ಕ ದಿನವಾರು ವೇಳಾಪಟ್ಟಿ",
      "ಪ್ರತಿ ಹಂತದ ಸಾರಿಗೆ, ಪ್ರಯಾಣದ ನಿಮಿಷ ಮತ್ತು ~₹ ಅಂದಾಜು ದರ",
      "ಬಜೆಟ್ ಹೊಂದಾಣಿಕೆ, ಕ್ಯಾಬ್‌ಗಿಂತ ಉಳಿತಾಯ ಮತ್ತು CO₂ ಹೋಲಿಕೆ",
    ],
    trips: [
      {
        id: "blr-night",
        tag: "ಬೆಂಗಳೂರು · 2 ದಿನ · ಸುರಕ್ಷಿತ",
        title: "ವಿಮಾನ ನಿಲ್ದಾಣದಿಂದ ಇಂದಿರಾನಗರ + ನಗರ ಸುತ್ತಾಟ",
        meta: "₹3,000 ಬಜೆಟ್ · ರಾತ್ರಿ 10 ಗಂಟೆ",
        prompt: "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye",
      },
      {
        id: "jai-heritage",
        tag: "ಜೈಪುರ · 2 ದಿನ · ಬಜೆಟ್",
        title: "ಕೋಟೆಗಳು, ಮಾರುಕಟ್ಟೆ ಮತ್ತು ಸ್ಥಳೀಯ ಆಹಾರ",
        meta: "₹2,500 ಬಜೆಟ್ · 2 ಪ್ರಯಾಣಿಕರು",
        prompt: "Jaipur 2 days for 2 people, budget 2500, forts, heritage and local food, cheapest rides",
      },
      {
        id: "del-metro",
        tag: "ದೆಹಲಿ · 1 ದಿನ · ವೇಗ",
        title: "ಹಳೆಯ ದೆಹಲಿಯಿಂದ ಇಂಡಿಯಾ ಗೇಟ್ ಮೆಟ್ರೋ",
        meta: "₹1,200 ಬಜೆಟ್ · ಬೆಳಿಗ್ಗೆ 9 ಗಂಟೆ",
        prompt: "Delhi 1 day starting 9 am, Old Delhi food, monuments and India Gate, budget 1200, fastest",
      },
    ],
  },
  ta: {
    heading: "மாதிரிப் பயணங்களை முயலுங்கள்",
    calcTitle: "திட்டமிடுபவர் கணக்கிடுவது",
    calcs: [
      "நகர இடங்கள் மற்றும் நேரத்திற்கு ஏற்ப தினசரி அட்டவணை",
      "ஒவ்வொரு பயணத்தின் போக்குவரத்து, நேரம் & ~₹ மதிப்பீட்டு கட்டணம்",
      "பட்ஜெட் பொருத்தம், கேப் ஒப்பீட்டு சேமிப்பு & CO₂ ஒப்பீடு",
    ],
    trips: [
      {
        id: "blr-night",
        tag: "பெங்களூரு · 2 நாட்கள் · இரவு",
        title: "விமான நிலையம் → இந்திராநகர் + நகரச் சுற்றுலா",
        meta: "₹3,000 பட்ஜெட் · இரவு 10 மணி",
        prompt: "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye",
      },
      {
        id: "jai-heritage",
        tag: "ஜெய்ப்பூர் · 2 நாட்கள் · பட்ஜெட்",
        title: "கோட்டைகள், சந்தை & உள்ளூர் உணவு",
        meta: "₹2,500 பட்ஜெட் · 2 பயணிகள்",
        prompt: "Jaipur 2 days for 2 people, budget 2500, forts, heritage and local food, cheapest rides",
      },
      {
        id: "del-metro",
        tag: "டெல்லி · 1 நாள் · வேகம்",
        title: "பழைய டெல்லி முதல் இந்தியா கேட் வரை மெட்ரோ",
        meta: "₹1,200 பட்ஜெட் · காலை 9 மணி",
        prompt: "Delhi 1 day starting 9 am, Old Delhi food, monuments and India Gate, budget 1200, fastest",
      },
    ],
  },
  te: {
    heading: "నమూనా ట్రిప్‌లను ప్రయత్నించండి",
    calcTitle: "ప్లానర్ మీ కోసం ఏం లెక్కిస్తుంది",
    calcs: [
      "నగర ప్రదేశాలు, సమయాలకు తగిన రోజువారీ షెడ్యూల్",
      "ప్రతి దశ రవాణా, ప్రయాణ నిమిషాలు & ~₹ అంచనా ఛార్జీలు",
      "బడ్జెట్ సరిపోలిక, క్యాబ్‌తో పోలిస్తే ఆదా & CO₂ పోలిక",
    ],
    trips: [
      {
        id: "blr-night",
        tag: "బెంగళూరు · 2 రోజులు · రాత్రి",
        title: "ఎయిర్‌పోర్ట్ నుండి ఇందిరానగర్ + సిటీ టూర్",
        meta: "₹3,000 బడ్జెట్ · రాత్రి 10 గంటలు",
        prompt: "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye",
      },
      {
        id: "jai-heritage",
        tag: "జైపూర్ · 2 రోజులు · బడ్జెట్",
        title: "కోటలు, బజార్లు & స్థానిక ఆహారం",
        meta: "₹2,500 బడ్జెట్ · 2 ప్రయాణికులు",
        prompt: "Jaipur 2 days for 2 people, budget 2500, forts, heritage and local food, cheapest rides",
      },
      {
        id: "del-metro",
        tag: "ఢిల్లీ · 1 రోజు · వేగం",
        title: "పాత ఢిల్లీ నుండి ఇండియా గేట్ మెట్రోలో",
        meta: "₹1,200 బడ్జెట్ · ఉదయం 9 గంటలు",
        prompt: "Delhi 1 day starting 9 am, Old Delhi food, monuments and India Gate, budget 1200, fastest",
      },
    ],
  },
  mr: {
    heading: "नमुना सहली वापरून पहा",
    calcTitle: "प्लॅनर तुमच्यासाठी काय मोजतो",
    calcs: [
      "शहरातील ठिकाणे आणि वेळेनुसार दररोजचे वेळापत्रक",
      "प्रत्येक टप्प्याचे वाहन, प्रवास वेळ आणि ~₹ अंदाजित भाडे",
      "बजेट जुळणी, कॅबच्या तुलनेत बचत आणि CO₂ तुलना",
    ],
    trips: [
      {
        id: "blr-night",
        tag: "बेंगळुरू · 2 दिवस · सुरक्षित",
        title: "विमानतळ ते इंदिरानगर + शहर दर्शन",
        meta: "₹3,000 बजेट · रात्री 10 वाजता",
        prompt: "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye",
      },
      {
        id: "jai-heritage",
        tag: "जयपूर · 2 दिवस · बजेट",
        title: "किल्ले, बाजार आणि स्थानिक जेवण",
        meta: "₹2,500 बजेट · 2 प्रवासी",
        prompt: "Jaipur 2 days for 2 people, budget 2500, forts, heritage and local food, cheapest rides",
      },
      {
        id: "del-metro",
        tag: "दिल्ली · 1 दिवस · वेगवान",
        title: "जुनी दिल्ली ते इंडिया गेट मेट्रोने",
        meta: "₹1,200 बजेट · सकाळी 9 वाजता",
        prompt: "Delhi 1 day starting 9 am, Old Delhi food, monuments and India Gate, budget 1200, fastest",
      },
    ],
  },
};

export function PlanEmptyHero({ onPick, disabled }: { onPick: (prompt: string) => void; disabled: boolean }) {
  const { locale } = useI18n();
  const s = SAMPLES[locale];

  return (
    <div className="space-y-4">
      <section aria-labelledby="plan-samples-heading">
        <h2 id="plan-samples-heading" className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">
          {s.heading}
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {s.trips.map((trip) => (
            <button
              key={trip.id}
              type="button"
              disabled={disabled}
              onClick={() => onPick(trip.prompt)}
              className="group flex flex-col justify-between rounded-[20px] border border-line bg-card p-4 text-left transition-[border-color,box-shadow] hover:border-metro hover:shadow-sm disabled:opacity-60"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-metro">{trip.tag}</p>
                <p className="mt-1.5 font-display text-base font-extrabold leading-snug text-ink group-hover:text-metro">
                  {trip.title}
                </p>
              </div>
              <p className="mt-3 border-t border-line/70 pt-2 text-xs font-semibold tabular-nums text-ink-soft">
                {trip.meta}
              </p>
            </button>
          ))}
        </div>
      </section>

      <Card className="rounded-[20px] bg-paper/70 p-4">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">{s.calcTitle}</p>
        <ul className="mt-2.5 grid gap-2 text-sm text-ink sm:grid-cols-3">
          {s.calcs.map((line, i) => (
            <li key={line} className="flex items-start gap-2 rounded-xl bg-card px-3 py-2.5 border border-line/70">
              <span aria-hidden className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-metro-soft text-xs font-extrabold text-metro tabular-nums">
                {i + 1}
              </span>
              <span className="leading-snug">{line}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
