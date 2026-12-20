"use client";

import { useEffect, useState } from "react";
import type { TripSavings } from "@/features/planner/savings";
import type { Itinerary } from "@/lib/schemas";
import type { Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { postJson } from "../api";
import { formatCo2, formatInr } from "../format";
import { whatsappUrl } from "../share";
import { Button, Card } from "../ui";
import { FareMeter } from "../ui/FareMeter";

type Copy = {
  title: string;
  saved: string;
  vs: string;
  yours: string;
  cab: string;
  co2: (v: string) => string;
  partial: (priced: number, rides: number) => string;
  share: string;
  shareText: (saved: string, co2: string, url: string) => string;
  note: string;
};

const COPY: Record<Locale, Copy> = {
  en: {
    title: "Your savings",
    saved: "saved",
    vs: "vs taking a cab for every ride",
    yours: "Your rides",
    cab: "Cab every ride",
    co2: (v) => `${v} less CO₂`,
    partial: (p, r) => `Based on ${p} of ${r} rides.`,
    share: "Share savings on WhatsApp",
    shareText: (saved, co2, url) => `I planned my trip with SmartJourney AI: about ${saved} cheaper (est.) and ${co2} less CO₂ than taking a cab for every ride. Plan yours: ${url}`,
    note: "~₹ est. Cab fares at the middle of their estimated range.",
  },
  hi: {
    title: "आपकी बचत",
    saved: "बचे",
    vs: "हर सफ़र कैब से करने की तुलना में",
    yours: "आपके सफ़र",
    cab: "हर सफ़र कैब से",
    co2: (v) => `${v} कम CO₂`,
    partial: (p, r) => `${r} में से ${p} सफ़रों के आधार पर।`,
    share: "बचत WhatsApp पर भेजें",
    shareText: (saved, co2, url) => `मैंने SmartJourney AI से यात्रा प्लान की: हर सफ़र कैब से करने के मुक़ाबले लगभग ${saved} सस्ती (अनुमान) और ${co2} कम CO₂। अपनी यात्रा प्लान करें: ${url}`,
    note: "~₹ अनुमान। कैब किराया अनुमानित सीमा के बीच का।",
  },
  kn: {
    title: "ನಿಮ್ಮ ಉಳಿತಾಯ",
    saved: "ಉಳಿತಾಯ",
    vs: "ಪ್ರತಿ ಪ್ರಯಾಣಕ್ಕೂ ಕ್ಯಾಬ್ ಬಳಸುವುದಕ್ಕೆ ಹೋಲಿಸಿದರೆ",
    yours: "ನಿಮ್ಮ ಪ್ರಯಾಣಗಳು",
    cab: "ಪ್ರತಿ ಪ್ರಯಾಣ ಕ್ಯಾಬ್",
    co2: (v) => `${v} ಕಡಿಮೆ CO₂`,
    partial: (p, r) => `${r} ಪ್ರಯಾಣಗಳಲ್ಲಿ ${p} ಆಧರಿಸಿ.`,
    share: "ಉಳಿತಾಯವನ್ನು WhatsApp ನಲ್ಲಿ ಹಂಚಿ",
    shareText: (saved, co2, url) => `SmartJourney AI ಮೂಲಕ ಪ್ರವಾಸ ಯೋಜಿಸಿದೆ: ಪ್ರತಿ ಪ್ರಯಾಣಕ್ಕೂ ಕ್ಯಾಬ್‌ಗಿಂತ ಸುಮಾರು ${saved} ಅಗ್ಗ (ಅಂದಾಜು) ಮತ್ತು ${co2} ಕಡಿಮೆ CO₂. ನಿಮ್ಮದನ್ನೂ ಯೋಜಿಸಿ: ${url}`,
    note: "~₹ ಅಂದಾಜು. ಕ್ಯಾಬ್ ದರ ಅಂದಾಜು ವ್ಯಾಪ್ತಿಯ ಮಧ್ಯದ್ದು.",
  },
  ta: {
    title: "உங்கள் சேமிப்பு",
    saved: "சேமிப்பு",
    vs: "ஒவ்வொரு பயணத்துக்கும் கேப் எடுப்பதோடு ஒப்பிடும்போது",
    yours: "உங்கள் பயணங்கள்",
    cab: "ஒவ்வொரு பயணமும் கேப்",
    co2: (v) => `${v} குறைவான CO₂`,
    partial: (p, r) => `${r} பயணங்களில் ${p} அடிப்படையில்.`,
    share: "சேமிப்பை WhatsApp இல் பகிருங்கள்",
    shareText: (saved, co2, url) => `SmartJourney AI மூலம் பயணத்தைத் திட்டமிட்டேன்: ஒவ்வொரு பயணத்துக்கும் கேப் எடுப்பதைவிட சுமார் ${saved} மலிவு (மதிப்பீடு), ${co2} குறைவான CO₂. உங்களுடையதைத் திட்டமிடுங்கள்: ${url}`,
    note: "~₹ மதிப்பீடு. கேப் கட்டணம் மதிப்பிட்ட வரம்பின் நடுவில்.",
  },
  te: {
    title: "మీ ఆదా",
    saved: "ఆదా",
    vs: "ప్రతి ప్రయాణానికి క్యాబ్ తీసుకోవడంతో పోలిస్తే",
    yours: "మీ ప్రయాణాలు",
    cab: "ప్రతి ప్రయాణం క్యాబ్",
    co2: (v) => `${v} తక్కువ CO₂`,
    partial: (p, r) => `${r} ప్రయాణాల్లో ${p} ఆధారంగా.`,
    share: "ఆదాను WhatsAppలో పంచుకోండి",
    shareText: (saved, co2, url) => `SmartJourney AIతో నా ట్రిప్ ప్లాన్ చేశాను: ప్రతి ప్రయాణానికి క్యాబ్ కంటే సుమారు ${saved} చౌక (అంచనా), ${co2} తక్కువ CO₂. మీదీ ప్లాన్ చేయండి: ${url}`,
    note: "~₹ అంచనా. క్యాబ్ ఛార్జీ అంచనా పరిధి మధ్యలోది.",
  },
  mr: {
    title: "तुमची बचत",
    saved: "वाचले",
    vs: "प्रत्येक प्रवास कॅबने करण्याच्या तुलनेत",
    yours: "तुमचे प्रवास",
    cab: "प्रत्येक प्रवास कॅबने",
    co2: (v) => `${v} कमी CO₂`,
    partial: (p, r) => `${r} पैकी ${p} प्रवासांवर आधारित.`,
    share: "बचत WhatsApp वर पाठवा",
    shareText: (saved, co2, url) => `मी SmartJourney AI ने सहल आखली: प्रत्येक प्रवास कॅबने करण्यापेक्षा सुमारे ${saved} स्वस्त (अंदाज) आणि ${co2} कमी CO₂. तुमची सहल आखा: ${url}`,
    note: "~₹ अंदाज. कॅब भाडे अंदाजित मर्यादेच्या मध्यभागी.",
  },
};

/** ₹ and CO2 saved against taking a cab for every ride. Hidden until priced, and when nothing is saved. */
export function SavingsCard({ itinerary, partySize }: { itinerary: Itinerary; partySize: number }) {
  const { locale } = useI18n();
  const c = COPY[locale];
  const [result, setResult] = useState<{ for: Itinerary; savings: TripSavings } | null>(null);
  const [shownInr, setShownInr] = useState(0);

  useEffect(() => {
    let live = true;
    if (itinerary.legs.length === 0) return;
    postJson<TripSavings>("/api/plan/savings", { city: itinerary.city, partySize, legs: itinerary.legs })
      .then((savings) => {
        if (!live) return;
        setResult({ for: itinerary, savings });
        // Start from ₹0 so the meter rolls up to the saving.
        requestAnimationFrame(() => live && setShownInr(Math.max(0, savings.savedInr)));
      })
      .catch(() => live && setResult(null));
    return () => {
      live = false;
    };
  }, [itinerary, partySize]);

  const s = result?.for === itinerary ? result.savings : null;
  if (!s || s.pricedRides === 0 || s.savedInr <= 0) return null;

  return (
    <Card className="sj-savings-glow relative overflow-hidden border-leaf/45 p-4">
      <div className="pointer-events-none absolute -right-8 -top-10 size-32 rounded-full bg-leaf-soft blur-2xl" aria-hidden />
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-leaf">{c.title}</p>
      <p className="mt-1 flex items-baseline gap-2">
        <FareMeter
          text={`~${formatInr(shownInr)}`}
          ariaLabel={`~${formatInr(s.savedInr)} ${c.saved}`}
          className="font-display text-4xl font-extrabold text-leaf"
        />
        <span className="font-semibold text-leaf">{c.saved}</span>
      </p>
      <p className="text-sm text-ink-soft">{c.vs}</p>
      <ul className="mt-3 space-y-1 text-sm">
        <li className="flex justify-between gap-2"><span>{c.yours}</span><span className="font-semibold tabular-nums">{formatInr(s.yourInr)}</span></li>
        <li className="flex justify-between gap-2"><span>{c.cab}</span><span className="font-semibold tabular-nums">~{formatInr(s.allCabInr)}</span></li>
        {s.savedCo2g > 0 ? <li className="font-semibold text-leaf">🌱 {c.co2(formatCo2(s.savedCo2g))}</li> : null}
      </ul>
      <p className="mt-2 text-xs text-ink-soft">
        {c.note} {s.pricedRides < s.rides ? c.partial(s.pricedRides, s.rides) : null}
      </p>
      <Button
        variant="secondary"
        className="mt-3 w-full border-leaf/40 text-leaf hover:border-leaf hover:bg-leaf-soft/50"
        onClick={() => window.open(whatsappUrl(c.shareText(`~${formatInr(s.savedInr)}`, formatCo2(Math.max(0, s.savedCo2g)), window.location.origin)), "_blank", "noopener,noreferrer")}
      >
        {c.share}
      </Button>
    </Card>
  );
}
