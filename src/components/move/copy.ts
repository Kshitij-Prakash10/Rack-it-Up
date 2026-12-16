import type { Locale } from "@/i18n/config";

/** Move-only copy for the city/endpoint correction states. Kept here so the shared message files stay untouched. */
export interface MoveCopy {
  /** A link endpoint that isn't a place in the selected city. */
  foreign: (place: string, city: string) => string;
  fixHint: (city: string) => string;
  useSuggested: string;
  /** Offline: the fallback place list is Bengaluru only. */
  offlineCity: (city: string) => string;
  badCity: string;
  /** Shown when the inputs no longer match the results below. `action` is the Compare button label. */
  stale: (action: string) => string;
  loadingPlaces: string;
}

export const MOVE_COPY: Record<Locale, MoveCopy> = {
  en: {
    foreign: (place, city) => `“${place}” isn't a place we have in ${city}.`,
    fixHint: (city) => `Pick both places in ${city} below, or start from a suggested trip.`,
    useSuggested: "Use a suggested trip",
    offlineCity: (city) => `Couldn't load the place list, so ${city} can't be compared right now. Offline, only Bengaluru's main stops are available.`,
    badCity: "This link's city isn't supported, so Bengaluru is shown.",
    stale: (action) => `These results are for your last comparison. Press “${action}” to update them.`,
    loadingPlaces: "Loading places",
  },
  hi: {
    foreign: (place, city) => `“${place}” ${city} में हमारी जगहों में नहीं है।`,
    fixHint: (city) => `नीचे ${city} की दोनों जगहें चुनें, या सुझाई गई यात्रा से शुरू करें।`,
    useSuggested: "सुझाई गई यात्रा लें",
    offlineCity: (city) => `जगहों की सूची लोड नहीं हुई, इसलिए अभी ${city} की तुलना नहीं हो सकती। ऑफ़लाइन सिर्फ़ बेंगलुरु के मुख्य स्टॉप उपलब्ध हैं।`,
    badCity: "इस लिंक का शहर समर्थित नहीं है, इसलिए बेंगलुरु दिखाया गया है।",
    stale: (action) => `ये नतीजे आपकी पिछली तुलना के हैं। अपडेट करने के लिए “${action}” दबाएँ।`,
    loadingPlaces: "जगहें लोड हो रही हैं",
  },
  kn: {
    foreign: (place, city) => `“${place}” ${city}ನಲ್ಲಿರುವ ನಮ್ಮ ಸ್ಥಳಗಳಲ್ಲಿ ಇಲ್ಲ.`,
    fixHint: (city) => `ಕೆಳಗೆ ${city}ನ ಎರಡೂ ಸ್ಥಳಗಳನ್ನು ಆರಿಸಿ, ಅಥವಾ ಸೂಚಿಸಿದ ಪ್ರಯಾಣದಿಂದ ಪ್ರಾರಂಭಿಸಿ.`,
    useSuggested: "ಸೂಚಿಸಿದ ಪ್ರಯಾಣ ಬಳಸಿ",
    offlineCity: (city) => `ಸ್ಥಳಗಳ ಪಟ್ಟಿ ಲೋಡ್ ಆಗಲಿಲ್ಲ, ಆದ್ದರಿಂದ ಈಗ ${city} ಹೋಲಿಸಲಾಗುವುದಿಲ್ಲ. ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಬೆಂಗಳೂರಿನ ಮುಖ್ಯ ನಿಲ್ದಾಣಗಳು ಮಾತ್ರ ಲಭ್ಯ.`,
    badCity: "ಈ ಲಿಂಕ್‌ನ ನಗರ ಬೆಂಬಲಿತವಲ್ಲ, ಆದ್ದರಿಂದ ಬೆಂಗಳೂರು ತೋರಿಸಲಾಗಿದೆ.",
    stale: (action) => `ಈ ಫಲಿತಾಂಶಗಳು ನಿಮ್ಮ ಹಿಂದಿನ ಹೋಲಿಕೆಯವು. ನವೀಕರಿಸಲು “${action}” ಒತ್ತಿ.`,
    loadingPlaces: "ಸ್ಥಳಗಳು ಲೋಡ್ ಆಗುತ್ತಿವೆ",
  },
  ta: {
    foreign: (place, city) => `“${place}” ${city} இல் உள்ள எங்கள் இடங்களில் இல்லை.`,
    fixHint: (city) => `கீழே ${city} இல் இரண்டு இடங்களையும் தேர்ந்தெடுக்கவும், அல்லது பரிந்துரைத்த பயணத்தில் தொடங்கவும்.`,
    useSuggested: "பரிந்துரைத்த பயணத்தைப் பயன்படுத்து",
    offlineCity: (city) => `இடப் பட்டியல் ஏற்றப்படவில்லை, அதனால் இப்போது ${city} ஒப்பிட முடியாது. ஆஃப்லைனில் பெங்களூரின் முக்கிய நிறுத்தங்கள் மட்டுமே உள்ளன.`,
    badCity: "இந்த இணைப்பின் நகரம் ஆதரிக்கப்படவில்லை, அதனால் பெங்களூரு காட்டப்படுகிறது.",
    stale: (action) => `இந்த முடிவுகள் உங்கள் முந்தைய ஒப்பீட்டுக்கானவை. புதுப்பிக்க “${action}” அழுத்தவும்.`,
    loadingPlaces: "இடங்கள் ஏற்றப்படுகின்றன",
  },
  te: {
    foreign: (place, city) => `“${place}” ${city}లో మా ప్రదేశాల్లో లేదు.`,
    fixHint: (city) => `కింద ${city}లోని రెండు ప్రదేశాలను ఎంచుకోండి, లేదా సూచించిన ప్రయాణంతో మొదలుపెట్టండి.`,
    useSuggested: "సూచించిన ప్రయాణం వాడండి",
    offlineCity: (city) => `ప్రదేశాల జాబితా లోడ్ కాలేదు, కాబట్టి ఇప్పుడు ${city} పోల్చలేము. ఆఫ్‌లైన్‌లో బెంగళూరు ప్రధాన స్టాప్‌లు మాత్రమే ఉన్నాయి.`,
    badCity: "ఈ లింక్‌లోని నగరానికి మద్దతు లేదు, కాబట్టి బెంగళూరు చూపిస్తున్నాం.",
    stale: (action) => `ఈ ఫలితాలు మీ గత పోలికవి. అప్‌డేట్ చేయడానికి “${action}” నొక్కండి.`,
    loadingPlaces: "ప్రదేశాలు లోడ్ అవుతున్నాయి",
  },
  mr: {
    foreign: (place, city) => `“${place}” ${city} मधील आमच्या ठिकाणांमध्ये नाही.`,
    fixHint: (city) => `खाली ${city} मधील दोन्ही ठिकाणे निवडा, किंवा सुचवलेल्या प्रवासापासून सुरुवात करा.`,
    useSuggested: "सुचवलेला प्रवास वापरा",
    offlineCity: (city) => `ठिकाणांची यादी लोड झाली नाही, त्यामुळे आत्ता ${city} ची तुलना करता येत नाही. ऑफलाइन फक्त बेंगळुरूचे मुख्य थांबे उपलब्ध आहेत.`,
    badCity: "या लिंकमधील शहर समर्थित नाही, म्हणून बेंगळुरू दाखवले आहे.",
    stale: (action) => `हे निकाल तुमच्या मागील तुलनेचे आहेत. अपडेट करण्यासाठी “${action}” दाबा.`,
    loadingPlaces: "ठिकाणे लोड होत आहेत",
  },
};
