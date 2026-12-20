import type { Locale } from "@/i18n/config";

export interface NavGroupCopy {
  journey: string;
  discovery: string;
  personal: string;
  more: string;
  moreMenu: string;
  trustLabel: string;
  trustHint: string;
  accountHint: string;
}

export const NAV_COPY: Record<Locale, NavGroupCopy> = {
  en: {
    journey: "Main journey",
    discovery: "Discovery",
    personal: "Personal",
    more: "More",
    moreMenu: "More destinations",
    trustLabel: "Trust & method",
    trustHint: "How numbers are computed",
    accountHint: "Profile & sync",
  },
  hi: {
    journey: "मुख्य यात्रा",
    discovery: "खोजें",
    personal: "व्यक्तिगत",
    more: "अधिक",
    moreMenu: "अन्य विकल्प",
    trustLabel: "भरोसा और तरीका",
    trustHint: "आँकड़े कैसे बनते हैं",
    accountHint: "प्रोफ़ाइल और सिंक",
  },
  kn: {
    journey: "ಮುಖ್ಯ ಪ್ರಯಾಣ",
    discovery: "ಅನ್ವೇಷಿಸಿ",
    personal: "ವೈಯಕ್ತಿಕ",
    more: "ಇನ್ನಷ್ಟು",
    moreMenu: "ಇನ್ನಷ್ಟು ಆಯ್ಕೆಗಳು",
    trustLabel: "ನಂಬಿಕೆ ಮತ್ತು ವಿಧಾನ",
    trustHint: "ಲೆಕ್ಕಾಚಾರ ಹೇಗೆ ನಡೆಯುತ್ತದೆ",
    accountHint: "ಪ್ರೊಫೈಲ್ ಮತ್ತು ಸಿಂಕ್",
  },
  ta: {
    journey: "முக்கிய பயணம்",
    discovery: "கண்டறியவும்",
    personal: "தனிப்பட்டவை",
    more: "மேலும்",
    moreMenu: "மேலும் பகுதிகள்",
    trustLabel: "நம்பிக்கை & முறை",
    trustHint: "கணக்கீடு எவ்வாறு செயல்படுகிறது",
    accountHint: "சுயவிவரம் & ஒத்திசைவு",
  },
  te: {
    journey: "ప్రధాన ప్రయాణం",
    discovery: "అన్వేషణ",
    personal: "వ్యక్తిగత",
    more: "మరిన్ని",
    moreMenu: "మరిన్ని విభాగాలు",
    trustLabel: "నమ్మకం & విధానం",
    trustHint: "లెక్కలు ఎలా పనిచేస్తాయి",
    accountHint: "ప్రొఫైల్ & సింక్",
  },
  mr: {
    journey: "मुख्य प्रवास",
    discovery: "शोध",
    personal: "वैयक्तिक",
    more: "अधिक",
    moreMenu: "अधिक पर्याय",
    trustLabel: "विश्वास आणि पद्धत",
    trustHint: "आकडे कसे मोजले जातात",
    accountHint: "प्रोफाइल आणि सिंक",
  },
};
