import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { getLocale } from "@/i18n/server";

const COPY: Record<Locale, { title: string; body: string; plan: string; explore: string; home: string }> = {
  en: { title: "Wrong turn.", body: "This page isn't on our map. Try planning a trip or exploring India instead.", plan: "Plan a trip", explore: "Explore India", home: "Home" },
  hi: { title: "गलत मोड़।", body: "यह पेज हमारे नक्शे पर नहीं है। यात्रा की योजना बनाइए या भारत घूमिए।", plan: "यात्रा की योजना", explore: "भारत घूमें", home: "होम" },
  kn: { title: "ತಪ್ಪು ತಿರುವು.", body: "ಈ ಪುಟ ನಮ್ಮ ನಕ್ಷೆಯಲ್ಲಿಲ್ಲ. ಪ್ರವಾಸ ಯೋಜಿಸಿ ಅಥವಾ ಭಾರತವನ್ನು ಅನ್ವೇಷಿಸಿ.", plan: "ಪ್ರವಾಸ ಯೋಜಿಸಿ", explore: "ಭಾರತ ಅನ್ವೇಷಿಸಿ", home: "ಮುಖಪುಟ" },
  ta: { title: "தவறான திருப்பம்.", body: "இந்தப் பக்கம் எங்கள் வரைபடத்தில் இல்லை. பயணம் திட்டமிடுங்கள் அல்லது இந்தியாவை ஆராயுங்கள்.", plan: "பயணம் திட்டமிடு", explore: "இந்தியாவை ஆராய்", home: "முகப்பு" },
  te: { title: "తప్పు మలుపు.", body: "ఈ పేజీ మా మ్యాప్‌లో లేదు. ప్రయాణం ప్లాన్ చేయండి లేదా భారత్‌ను అన్వేషించండి.", plan: "ప్రయాణం ప్లాన్", explore: "భారత్ అన్వేషణ", home: "హోమ్" },
  mr: { title: "चुकीचे वळण.", body: "हे पान आमच्या नकाशावर नाही. प्रवासाची योजना करा किंवा भारत पाहा.", plan: "प्रवास योजना", explore: "भारत पाहा", home: "होम" },
};

export default async function NotFound() {
  const c = COPY[await getLocale()];
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <p aria-hidden className="text-6xl">🧭</p>
      <p className="mt-4 font-display text-sm font-bold uppercase tracking-[0.18em] text-metro">404</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold">{c.title}</h1>
      <p className="mt-3 text-ink-soft">{c.body}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/plan" className="press rounded-full bg-metro px-5 py-2.5 font-bold text-card">{c.plan}</Link>
        <Link href="/explore" className="press rounded-full border border-line bg-card px-5 py-2.5 font-bold">{c.explore}</Link>
        <Link href="/home" className="press rounded-full border border-line bg-card px-5 py-2.5 font-bold">{c.home}</Link>
      </div>
    </div>
  );
}
