import type { Locale } from "@/i18n/config";
import type { Constraints } from "@/lib/schemas";
import { cityIn } from "@/lib/seed/cities";

/**
 * True when the message gave us nothing to plan with: no place, city, budget,
 * time, interest or number. The plan then uses defaults, so we say so.
 */
export function isVagueRequest(text: string, c: Constraints): boolean {
  return c.city === "bengaluru" && !c.originText && !c.destinationText && c.budgetInr === null && !c.departAt && !c.timeSlot
    && c.interests.length === 0 && c.partySize === 1 && !cityIn(text) && !/[0-9०-९]/.test(text);
}

export const VAGUE_COPY: Record<Locale, string> = {
  en: "We couldn't find a trip in that message, so this is a sample 2-day Bengaluru plan. Try: “2 days in Jaipur, ₹4,000, food and forts”.",
  hi: "उस संदेश में हमें कोई यात्रा नहीं मिली, इसलिए यह बेंगलुरु की 2 दिन की नमूना योजना है। ऐसे लिखें: “जयपुर 2 दिन, ₹4,000, खाना और किले”।",
  kn: "ಆ ಸಂದೇಶದಲ್ಲಿ ಪ್ರವಾಸದ ವಿವರ ಸಿಗಲಿಲ್ಲ, ಹಾಗಾಗಿ ಇದು ಬೆಂಗಳೂರಿನ 2 ದಿನದ ಮಾದರಿ ಯೋಜನೆ. ಹೀಗೆ ಬರೆಯಿರಿ: “ಜೈಪುರ 2 ದಿನ, ₹4,000, ಊಟ ಮತ್ತು ಕೋಟೆಗಳು”.",
  ta: "அந்தச் செய்தியில் பயண விவரம் இல்லை, அதனால் இது பெங்களூரு 2 நாள் மாதிரித் திட்டம். இப்படி எழுதுங்கள்: “ஜெய்ப்பூர் 2 நாள், ₹4,000, உணவு மற்றும் கோட்டைகள்”.",
  te: "ఆ సందేశంలో ప్రయాణ వివరాలు దొరకలేదు, అందుకే ఇది బెంగళూరు 2 రోజుల నమూనా ప్లాన్. ఇలా రాయండి: “జైపూర్ 2 రోజులు, ₹4,000, ఆహారం మరియు కోటలు”.",
  mr: "त्या संदेशात प्रवासाची माहिती सापडली नाही, म्हणून ही बंगळुरूची 2 दिवसांची नमुना योजना आहे. असे लिहा: “जयपूर 2 दिवस, ₹4,000, खाणे आणि किल्ले”.",
};
