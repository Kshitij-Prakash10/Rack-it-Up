import type { Locale } from "@/i18n/config";

export interface TrustCopy {
  title: string;
  kicker: string;
  heading: string;
  headingEm: string;
  lede: string;
  splitTitle: string;
  codeTitle: string;
  code: string[];
  aiTitle: string;
  ai: string[];
  evalTitle: string;
  evalLede: (cases: number, written: string) => string;
  fields: string;
  messages: string;
  fieldNames: Record<"city" | "days" | "budgetInr" | "partySize" | "departAt" | "preference" | "safety" | "womenOnlyCompanions", string>;
  missesTitle: string;
  missLine: (field: string, got: string, expected: string) => string;
  evalNote: string;
  fallbackTitle: string;
  fallback: { title: string; body: string }[];
  dataTitle: string;
  data: (cities: number, priced: number, landmarks: number, sources: number) => string[];
  labelsTitle: string;
  labels: string[];
  privacyTitle: string;
  privacy: string[];
  health: string;
  tryIt: string;
}

const en: TrustCopy = {
  title: "How SmartJourney decides",
  kicker: "Trust & method",
  heading: "Numbers you can",
  headingEm: "audit",
  lede: "SmartJourney is a neutral referee for getting around India. Here is exactly what code decides, what AI does, how well it works, and what happens when something fails.",
  splitTitle: "Maths by code · words by AI",
  codeTitle: "Code decides",
  code: [
    "Every fare, from published meter tariffs and fare slabs",
    "Every minute, from road distances and est. traffic by time of day",
    "Every gram of CO₂, from per-km emission factors",
    "The ranking: a weighted score you can open on any ride",
    "Budgets, totals and fare splits",
  ],
  aiTitle: "AI only",
  ai: [
    "Reads your message (English, Hindi or Hinglish) into a strict schema",
    "Writes the one-line reason, using only facts the code gives it",
    "Every AI answer is schema-checked; a reason with a number not in our facts is thrown away",
  ],
  evalTitle: "Measured on our own test set",
  evalLede: (cases, written) => `${cases} hand-written trip requests in English, Hinglish and Hindi, with the right answers written down first (${written}). Scored here on the no-AI parser, the path every request falls back to.`,
  fields: "fields read correctly",
  messages: "messages fully right",
  fieldNames: { city: "City", days: "Days", budgetInr: "Budget", partySize: "Group size", departAt: "Time", preference: "Preference", safety: "Safety", womenOnlyCompanions: "Women-only" },
  missesTitle: "Where it still slips",
  missLine: (field, got, expected) => `${field}: read ${got}, should be ${expected}`,
  evalNote: "These are the no-AI results; the live AI parser is checked against the same schema on every request.",
  fallbackTitle: "When something fails, the app keeps working",
  fallback: [
    { title: "AI slow or down", body: "Up to 18 s across providers, then our rule-based parser and template reasons take over." },
    { title: "Routing down", body: "Committed road-distance cache first, then OSRM, then a straight-line estimate × detour factor, always labelled." },
    { title: "No weather", body: "Ranking runs without the rain rule and says so." },
  ],
  dataTitle: "What the numbers stand on",
  data: (cities, priced, landmarks, sources) => [
    `${cities} cities for Plan and Move, ${priced} with their own fare tables`,
    `${landmarks} landmarks with metro and stop access distances`,
    `${sources} published sources behind tariffs, fares and emission factors, named on every ride`,
  ],
  labelsTitle: "Honest labels",
  labels: ["~₹ est. on every estimate", "\"est. traffic\" — never live traffic", "\"Demo data — fictional\" on sample companions", "We never call a route \"safe\": we show lower-risk choices and why"],
  privacyTitle: "Privacy",
  privacy: [
    "API keys stay on the server; nothing secret ships to your browser",
    "We don't log the text you type; error logs keep only a short error message",
    "Preferences and saved trips stay in your browser",
  ],
  health: "Live system check",
  tryIt: "Open any ride's “How we calculated this”",
};

const hi: TrustCopy = {
  title: "SmartJourney कैसे तय करता है",
  kicker: "भरोसा और तरीका",
  heading: "ऐसे आँकड़े जिन्हें आप",
  headingEm: "जाँच सकें",
  lede: "SmartJourney भारत में आने-जाने का निष्पक्ष रेफ़री है। यहाँ साफ़ लिखा है कि कोड क्या तय करता है, AI क्या करता है, यह कितना सही है और कुछ बिगड़ने पर क्या होता है।",
  splitTitle: "हिसाब कोड से · शब्द AI से",
  codeTitle: "कोड तय करता है",
  code: ["हर किराया, प्रकाशित मीटर दरों और किराया स्लैब से", "हर मिनट, सड़क दूरी और समय के हिसाब से अनुमानित ट्रैफ़िक से", "हर ग्राम CO₂, प्रति किमी उत्सर्जन से", "रैंकिंग: तौला हुआ स्कोर, जिसे किसी भी सफ़र पर खोल सकते हैं", "बजट, कुल योग और किराये का बँटवारा"],
  aiTitle: "AI सिर्फ़",
  ai: ["आपका संदेश (अंग्रेज़ी, हिंदी या हिंग्लिश) एक तय ढाँचे में पढ़ता है", "एक लाइन का कारण लिखता है, सिर्फ़ कोड के दिए तथ्यों से", "हर AI जवाब की जाँच होती है; तथ्यों से बाहर का कोई अंक हो तो कारण हटा दिया जाता है"],
  evalTitle: "हमारे अपने टेस्ट सेट पर मापा गया",
  evalLede: (cases, written) => `अंग्रेज़ी, हिंग्लिश और हिंदी में ${cases} हाथ से लिखे अनुरोध, जिनके सही जवाब पहले लिखे गए (${written})। यहाँ बिना-AI पार्सर पर नापा गया, जिस पर हर अनुरोध लौटता है।`,
  fields: "फ़ील्ड सही पढ़े",
  messages: "संदेश पूरी तरह सही",
  fieldNames: { city: "शहर", days: "दिन", budgetInr: "बजट", partySize: "लोग", departAt: "समय", preference: "पसंद", safety: "सुरक्षा", womenOnlyCompanions: "सिर्फ़ महिलाएँ" },
  missesTitle: "जहाँ अभी चूक होती है",
  missLine: (field, got, expected) => `${field}: पढ़ा ${got}, होना चाहिए ${expected}`,
  evalNote: "ये बिना-AI नतीजे हैं; लाइव AI पार्सर हर अनुरोध पर इसी ढाँचे से जाँचा जाता है।",
  fallbackTitle: "कुछ बिगड़े तो भी ऐप चलता रहता है",
  fallback: [
    { title: "AI धीमा या बंद", body: "सभी प्रदाताओं में 18 सेकंड तक, फिर हमारा नियम-आधारित पार्सर और तैयार कारण।" },
    { title: "रूटिंग बंद", body: "पहले सहेजी सड़क दूरी, फिर OSRM, फिर सीधी दूरी × घुमाव, हमेशा लेबल के साथ।" },
    { title: "मौसम नहीं", body: "बारिश के नियम के बिना रैंकिंग, और यह बताया जाता है।" },
  ],
  dataTitle: "आँकड़े किस पर टिके हैं",
  data: (cities, priced, landmarks, sources) => [`Plan और Move के लिए ${cities} शहर, ${priced} की अपनी किराया तालिका`, `मेट्रो और स्टॉप दूरी के साथ ${landmarks} जगहें`, `दरों, किराये और उत्सर्जन के पीछे ${sources} प्रकाशित स्रोत, हर सफ़र पर नाम के साथ`],
  labelsTitle: "ईमानदार लेबल",
  labels: ["हर अनुमान पर ~₹ अनुमान", "\"अनुमानित ट्रैफ़िक\" — कभी लाइव नहीं", "नमूना साथियों पर \"डेमो डेटा — काल्पनिक\"", "हम किसी रास्ते को \"सुरक्षित\" नहीं कहते: कम जोखिम वाले विकल्प और कारण दिखाते हैं"],
  privacyTitle: "निजता",
  privacy: ["API कुंजियाँ सर्वर पर रहती हैं; ब्राउज़र में कुछ गुप्त नहीं जाता", "आप जो लिखते हैं उसे हम लॉग नहीं करते; एरर लॉग में सिर्फ़ छोटा संदेश रहता है", "पसंद और सहेजी यात्राएँ आपके ब्राउज़र में रहती हैं"],
  health: "लाइव सिस्टम जाँच",
  tryIt: "किसी भी सफ़र पर “हमने यह कैसे निकाला” खोलें",
};

const kn: TrustCopy = {
  title: "SmartJourney ಹೇಗೆ ನಿರ್ಧರಿಸುತ್ತದೆ",
  kicker: "ನಂಬಿಕೆ ಮತ್ತು ವಿಧಾನ",
  heading: "ನೀವು",
  headingEm: "ಪರಿಶೀಲಿಸಬಹುದಾದ ಅಂಕಿಗಳು",
  lede: "SmartJourney ಭಾರತದಲ್ಲಿ ಓಡಾಟಕ್ಕೆ ತಟಸ್ಥ ತೀರ್ಪುಗಾರ. ಕೋಡ್ ಏನು ನಿರ್ಧರಿಸುತ್ತದೆ, AI ಏನು ಮಾಡುತ್ತದೆ, ಎಷ್ಟು ಸರಿಯಾಗಿದೆ ಮತ್ತು ಏನಾದರೂ ವಿಫಲವಾದರೆ ಏನಾಗುತ್ತದೆ ಎಂಬುದು ಇಲ್ಲಿದೆ.",
  splitTitle: "ಲೆಕ್ಕ ಕೋಡ್‌ನಿಂದ · ಪದಗಳು AI ಯಿಂದ",
  codeTitle: "ಕೋಡ್ ನಿರ್ಧರಿಸುತ್ತದೆ",
  code: ["ಪ್ರತಿ ದರ, ಪ್ರಕಟಿತ ಮೀಟರ್ ದರ ಮತ್ತು ದರ ಹಂತಗಳಿಂದ", "ಪ್ರತಿ ನಿಮಿಷ, ರಸ್ತೆ ದೂರ ಮತ್ತು ಸಮಯದ ಅಂದಾಜು ಟ್ರಾಫಿಕ್‌ನಿಂದ", "ಪ್ರತಿ ಗ್ರಾಂ CO₂, ಪ್ರತಿ ಕಿಮೀ ಹೊರಸೂಸುವಿಕೆಯಿಂದ", "ಶ್ರೇಣಿ: ಯಾವುದೇ ಪ್ರಯಾಣದಲ್ಲಿ ತೆರೆಯಬಹುದಾದ ತೂಕದ ಅಂಕ", "ಬಜೆಟ್, ಒಟ್ಟು ಮತ್ತು ದರ ಹಂಚಿಕೆ"],
  aiTitle: "AI ಕೇವಲ",
  ai: ["ನಿಮ್ಮ ಸಂದೇಶವನ್ನು (ಇಂಗ್ಲಿಷ್, ಹಿಂದಿ ಅಥವಾ ಹಿಂಗ್ಲಿಷ್) ಕಟ್ಟುನಿಟ್ಟಾದ ರೂಪಕ್ಕೆ ಓದುತ್ತದೆ", "ಕೋಡ್ ನೀಡಿದ ಸಂಗತಿಗಳಿಂದ ಮಾತ್ರ ಒಂದು ಸಾಲಿನ ಕಾರಣ ಬರೆಯುತ್ತದೆ", "ಪ್ರತಿ AI ಉತ್ತರವನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ; ಸಂಗತಿಗಳಲ್ಲಿಲ್ಲದ ಅಂಕಿ ಇದ್ದರೆ ಕಾರಣವನ್ನು ತೆಗೆಯಲಾಗುತ್ತದೆ"],
  evalTitle: "ನಮ್ಮದೇ ಪರೀಕ್ಷಾ ಸೆಟ್‌ನಲ್ಲಿ ಅಳೆಯಲಾಗಿದೆ",
  evalLede: (cases, written) => `ಇಂಗ್ಲಿಷ್, ಹಿಂಗ್ಲಿಷ್ ಮತ್ತು ಹಿಂದಿಯಲ್ಲಿ ${cases} ಕೈಬರಹದ ವಿನಂತಿಗಳು, ಸರಿಯಾದ ಉತ್ತರಗಳನ್ನು ಮೊದಲೇ ಬರೆದಿದೆ (${written}). ಪ್ರತಿ ವಿನಂತಿಯೂ ಹಿಂತಿರುಗುವ AI ಇಲ್ಲದ ಪಾರ್ಸರ್ ಮೇಲೆ ಅಳೆಯಲಾಗಿದೆ.`,
  fields: "ಕ್ಷೇತ್ರಗಳು ಸರಿಯಾಗಿ ಓದಲಾಗಿದೆ",
  messages: "ಸಂದೇಶಗಳು ಸಂಪೂರ್ಣ ಸರಿ",
  fieldNames: { city: "ನಗರ", days: "ದಿನಗಳು", budgetInr: "ಬಜೆಟ್", partySize: "ಜನರು", departAt: "ಸಮಯ", preference: "ಆಯ್ಕೆ", safety: "ಸುರಕ್ಷತೆ", womenOnlyCompanions: "ಮಹಿಳೆಯರು ಮಾತ್ರ" },
  missesTitle: "ಇನ್ನೂ ತಪ್ಪುವ ಕಡೆ",
  missLine: (field, got, expected) => `${field}: ಓದಿದ್ದು ${got}, ಇರಬೇಕಾದ್ದು ${expected}`,
  evalNote: "ಇವು AI ಇಲ್ಲದ ಫಲಿತಾಂಶಗಳು; ಲೈವ್ AI ಪಾರ್ಸರ್ ಅನ್ನು ಪ್ರತಿ ವಿನಂತಿಯಲ್ಲೂ ಇದೇ ರೂಪದ ವಿರುದ್ಧ ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ.",
  fallbackTitle: "ಏನಾದರೂ ವಿಫಲವಾದರೂ ಆ್ಯಪ್ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
  fallback: [
    { title: "AI ನಿಧಾನ ಅಥವಾ ಸ್ಥಗಿತ", body: "ಎಲ್ಲ ಸೇವಾದಾರರಲ್ಲಿ 18 ಸೆಕೆಂಡ್‌ವರೆಗೆ, ನಂತರ ನಿಯಮ ಆಧಾರಿತ ಪಾರ್ಸರ್ ಮತ್ತು ಸಿದ್ಧ ಕಾರಣಗಳು." },
    { title: "ರೂಟಿಂಗ್ ಸ್ಥಗಿತ", body: "ಮೊದಲು ಉಳಿಸಿದ ರಸ್ತೆ ದೂರ, ನಂತರ OSRM, ನಂತರ ನೇರ ದೂರ × ತಿರುವು ಅಂಶ, ಯಾವಾಗಲೂ ಲೇಬಲ್‌ನೊಂದಿಗೆ." },
    { title: "ಹವಾಮಾನ ಇಲ್ಲ", body: "ಮಳೆ ನಿಯಮವಿಲ್ಲದೆ ಶ್ರೇಣಿ, ಅದನ್ನು ತಿಳಿಸಲಾಗುತ್ತದೆ." },
  ],
  dataTitle: "ಅಂಕಿಗಳ ಆಧಾರ",
  data: (cities, priced, landmarks, sources) => [`Plan ಮತ್ತು Move ಗಾಗಿ ${cities} ನಗರಗಳು, ${priced} ಕ್ಕೆ ಸ್ವಂತ ದರ ಪಟ್ಟಿ`, `ಮೆಟ್ರೋ ಮತ್ತು ನಿಲ್ದಾಣ ದೂರದೊಂದಿಗೆ ${landmarks} ಸ್ಥಳಗಳು`, `ದರ ಮತ್ತು ಹೊರಸೂಸುವಿಕೆಯ ಹಿಂದೆ ${sources} ಪ್ರಕಟಿತ ಮೂಲಗಳು, ಪ್ರತಿ ಪ್ರಯಾಣದಲ್ಲಿ ಹೆಸರಿಸಲಾಗಿದೆ`],
  labelsTitle: "ಪ್ರಾಮಾಣಿಕ ಲೇಬಲ್‌ಗಳು",
  labels: ["ಪ್ರತಿ ಅಂದಾಜಿಗೆ ~₹ ಅಂದಾಜು", "\"ಅಂದಾಜು ಟ್ರಾಫಿಕ್\" — ಎಂದಿಗೂ ಲೈವ್ ಅಲ್ಲ", "ಮಾದರಿ ಸಹಯಾತ್ರಿಗಳಿಗೆ \"ಡೆಮೊ ಡೇಟಾ — ಕಾಲ್ಪನಿಕ\"", "ಯಾವ ಮಾರ್ಗವನ್ನೂ \"ಸುರಕ್ಷಿತ\" ಎನ್ನುವುದಿಲ್ಲ: ಕಡಿಮೆ ಅಪಾಯದ ಆಯ್ಕೆ ಮತ್ತು ಕಾರಣ ತೋರಿಸುತ್ತೇವೆ"],
  privacyTitle: "ಗೌಪ್ಯತೆ",
  privacy: ["API ಕೀಗಳು ಸರ್ವರ್‌ನಲ್ಲೇ ಇರುತ್ತವೆ; ಬ್ರೌಸರ್‌ಗೆ ರಹಸ್ಯವೇನೂ ಬರುವುದಿಲ್ಲ", "ನೀವು ಬರೆಯುವುದನ್ನು ನಾವು ಲಾಗ್ ಮಾಡುವುದಿಲ್ಲ; ದೋಷ ಲಾಗ್‌ನಲ್ಲಿ ಚಿಕ್ಕ ಸಂದೇಶ ಮಾತ್ರ", "ಆಯ್ಕೆಗಳು ಮತ್ತು ಉಳಿಸಿದ ಪ್ರವಾಸಗಳು ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲೇ"],
  health: "ಲೈವ್ ವ್ಯವಸ್ಥೆ ಪರಿಶೀಲನೆ",
  tryIt: "ಯಾವುದೇ ಪ್ರಯಾಣದಲ್ಲಿ “ನಾವು ಇದನ್ನು ಹೇಗೆ ಲೆಕ್ಕ ಹಾಕಿದೆವು” ತೆರೆಯಿರಿ",
};

const ta: TrustCopy = {
  title: "SmartJourney எப்படி முடிவு செய்கிறது",
  kicker: "நம்பிக்கை & முறை",
  heading: "நீங்கள்",
  headingEm: "சரிபார்க்கக்கூடிய எண்கள்",
  lede: "SmartJourney இந்தியாவில் பயணத்துக்கான நடுநிலை நடுவர். குறியீடு எதை முடிவு செய்கிறது, AI என்ன செய்கிறது, அது எவ்வளவு சரி, ஏதாவது தோல்வியுற்றால் என்ன நடக்கும் என்பது இங்கே.",
  splitTitle: "கணக்கு குறியீட்டால் · சொற்கள் AI ஆல்",
  codeTitle: "குறியீடு முடிவு செய்கிறது",
  code: ["ஒவ்வொரு கட்டணமும், வெளியிடப்பட்ட மீட்டர் விகிதம் மற்றும் கட்டணப் படிகளிலிருந்து", "ஒவ்வொரு நிமிடமும், சாலைத் தூரம் மற்றும் நேரப்படி மதிப்பிட்ட போக்குவரத்திலிருந்து", "ஒவ்வொரு கிராம் CO₂-வும், கிமீக்கான உமிழ்வுக் காரணியிலிருந்து", "தரவரிசை: எந்தப் பயணத்திலும் திறக்கக்கூடிய எடையிட்ட மதிப்பெண்", "பட்ஜெட், மொத்தம், கட்டணப் பகிர்வு"],
  aiTitle: "AI மட்டும்",
  ai: ["உங்கள் செய்தியை (ஆங்கிலம், இந்தி அல்லது ஹிங்லிஷ்) கண்டிப்பான வடிவத்தில் படிக்கிறது", "குறியீடு தரும் உண்மைகளை மட்டும் கொண்டு ஒரு வரிக் காரணம் எழுதுகிறது", "ஒவ்வொரு AI பதிலும் சரிபார்க்கப்படுகிறது; உண்மைகளில் இல்லாத எண் இருந்தால் காரணம் நீக்கப்படும்"],
  evalTitle: "எங்கள் சொந்த சோதனைத் தொகுப்பில் அளக்கப்பட்டது",
  evalLede: (cases, written) => `ஆங்கிலம், ஹிங்லிஷ், இந்தியில் ${cases} கையால் எழுதிய கோரிக்கைகள்; சரியான பதில்கள் முன்பே எழுதப்பட்டவை (${written}). ஒவ்வொரு கோரிக்கையும் திரும்பும் AI இல்லாத பாகுபடுத்தியில் அளக்கப்பட்டது.`,
  fields: "புலங்கள் சரியாகப் படிக்கப்பட்டன",
  messages: "செய்திகள் முழுமையாகச் சரி",
  fieldNames: { city: "நகரம்", days: "நாட்கள்", budgetInr: "பட்ஜெட்", partySize: "குழு அளவு", departAt: "நேரம்", preference: "விருப்பம்", safety: "பாதுகாப்பு", womenOnlyCompanions: "பெண்கள் மட்டும்" },
  missesTitle: "இன்னும் தவறும் இடங்கள்",
  missLine: (field, got, expected) => `${field}: படித்தது ${got}, இருக்க வேண்டியது ${expected}`,
  evalNote: "இவை AI இல்லாத முடிவுகள்; நேரடி AI பாகுபடுத்தி ஒவ்வொரு கோரிக்கையிலும் இதே வடிவத்துக்கு எதிராகச் சரிபார்க்கப்படுகிறது.",
  fallbackTitle: "ஏதாவது தோல்வியுற்றாலும் ஆப் இயங்கும்",
  fallback: [
    { title: "AI மெதுவாக அல்லது நின்றால்", body: "அனைத்து வழங்குநர்களிலும் 18 வினாடி வரை, பிறகு விதி அடிப்படையிலான பாகுபடுத்தி மற்றும் தயார் காரணங்கள்." },
    { title: "வழிகாட்டல் நின்றால்", body: "முதலில் சேமித்த சாலைத் தூரம், பிறகு OSRM, பிறகு நேர்கோட்டுத் தூரம் × சுற்றுக் காரணி, எப்போதும் குறியிடப்பட்டு." },
    { title: "வானிலை இல்லை", body: "மழை விதி இல்லாமல் தரவரிசை, அது தெரிவிக்கப்படும்." },
  ],
  dataTitle: "எண்களின் அடிப்படை",
  data: (cities, priced, landmarks, sources) => [`Plan, Move-க்கு ${cities} நகரங்கள், ${priced} நகரங்களுக்குச் சொந்தக் கட்டண அட்டவணை`, `மெட்ரோ, நிறுத்தத் தூரங்களுடன் ${landmarks} இடங்கள்`, `கட்டணம், உமிழ்வுக்குப் பின்னால் ${sources} வெளியிடப்பட்ட மூலங்கள், ஒவ்வொரு பயணத்திலும் பெயருடன்`],
  labelsTitle: "நேர்மையான குறிப்புகள்",
  labels: ["ஒவ்வொரு மதிப்பீட்டிலும் ~₹ மதிப்பீடு", "\"மதிப்பிட்ட போக்குவரத்து\" — நேரடி அல்ல", "மாதிரி துணைகளுக்கு \"டெமோ தரவு — கற்பனை\"", "எந்த வழியையும் \"பாதுகாப்பானது\" என்று சொல்வதில்லை: குறைந்த அபாயத் தேர்வுகளையும் காரணத்தையும் காட்டுகிறோம்"],
  privacyTitle: "தனியுரிமை",
  privacy: ["API சாவிகள் சர்வரிலேயே; உலாவிக்கு ரகசியம் எதுவும் வராது", "நீங்கள் எழுதுவதை நாங்கள் பதிவு செய்வதில்லை; பிழைப் பதிவில் சிறிய செய்தி மட்டும்", "விருப்பங்களும் சேமித்த பயணங்களும் உங்கள் உலாவியிலேயே"],
  health: "நேரடி அமைப்புச் சோதனை",
  tryIt: "எந்தப் பயணத்திலும் “இதை எப்படிக் கணக்கிட்டோம்” திறக்கவும்",
};

const te: TrustCopy = {
  title: "SmartJourney ఎలా నిర్ణయిస్తుంది",
  kicker: "నమ్మకం & పద్ధతి",
  heading: "మీరు",
  headingEm: "తనిఖీ చేయగల అంకెలు",
  lede: "SmartJourney భారతదేశంలో రాకపోకలకు తటస్థ రిఫరీ. కోడ్ ఏం నిర్ణయిస్తుంది, AI ఏం చేస్తుంది, అది ఎంత సరిగ్గా పనిచేస్తుంది, ఏదైనా విఫలమైతే ఏమవుతుంది అన్నది ఇక్కడ ఉంది.",
  splitTitle: "లెక్క కోడ్‌తో · మాటలు AIతో",
  codeTitle: "కోడ్ నిర్ణయిస్తుంది",
  code: ["ప్రతి ఛార్జీ, ప్రచురించిన మీటర్ రేట్లు, ఛార్జీ శ్రేణుల నుంచి", "ప్రతి నిమిషం, రోడ్డు దూరం, సమయాన్ని బట్టి అంచనా ట్రాఫిక్ నుంచి", "ప్రతి గ్రాము CO₂, కి.మీ.కు ఉద్గార కారకం నుంచి", "ర్యాంకింగ్: ఏ ప్రయాణంలోనైనా తెరవగల తూకపు స్కోరు", "బడ్జెట్, మొత్తాలు, ఛార్జీ పంపకాలు"],
  aiTitle: "AI కేవలం",
  ai: ["మీ సందేశాన్ని (ఇంగ్లిష్, హిందీ లేదా హింగ్లిష్) కచ్చితమైన రూపంలో చదువుతుంది", "కోడ్ ఇచ్చిన వాస్తవాలతో మాత్రమే ఒక వాక్య కారణం రాస్తుంది", "ప్రతి AI జవాబు తనిఖీ అవుతుంది; వాస్తవాల్లో లేని అంకె ఉంటే కారణాన్ని తీసేస్తాం"],
  evalTitle: "మా సొంత పరీక్షా సెట్‌పై కొలిచాం",
  evalLede: (cases, written) => `ఇంగ్లిష్, హింగ్లిష్, హిందీలో ${cases} చేతిరాత అభ్యర్థనలు, సరైన జవాబులు ముందే రాశాం (${written}). ప్రతి అభ్యర్థన తిరిగి వచ్చే AI లేని పార్సర్‌పై కొలిచాం.`,
  fields: "ఫీల్డ్‌లు సరిగ్గా చదివింది",
  messages: "సందేశాలు పూర్తిగా సరి",
  fieldNames: { city: "నగరం", days: "రోజులు", budgetInr: "బడ్జెట్", partySize: "మంది", departAt: "సమయం", preference: "ఎంపిక", safety: "భద్రత", womenOnlyCompanions: "మహిళలు మాత్రమే" },
  missesTitle: "ఇంకా తప్పే చోట్లు",
  missLine: (field, got, expected) => `${field}: చదివింది ${got}, ఉండాల్సింది ${expected}`,
  evalNote: "ఇవి AI లేని ఫలితాలు; లైవ్ AI పార్సర్‌ను ప్రతి అభ్యర్థనలో ఇదే రూపంతో తనిఖీ చేస్తాం.",
  fallbackTitle: "ఏదైనా విఫలమైనా యాప్ పనిచేస్తుంది",
  fallback: [
    { title: "AI నెమ్మదిగా లేదా ఆగితే", body: "అన్ని సేవాదారుల్లో 18 సెకన్ల వరకు, తర్వాత నియమాల పార్సర్, సిద్ధ కారణాలు." },
    { title: "రూటింగ్ ఆగితే", body: "ముందు దాచిన రోడ్డు దూరం, తర్వాత OSRM, తర్వాత నేరుగా దూరం × మలుపు కారకం, ఎప్పుడూ లేబుల్‌తో." },
    { title: "వాతావరణం లేకపోతే", body: "వర్షం నియమం లేకుండా ర్యాంకింగ్, అది చెబుతాం." },
  ],
  dataTitle: "అంకెలకు ఆధారం",
  data: (cities, priced, landmarks, sources) => [`Plan, Moveకి ${cities} నగరాలు, ${priced} నగరాలకు సొంత ఛార్జీ పట్టికలు`, `మెట్రో, స్టాప్ దూరాలతో ${landmarks} ప్రదేశాలు`, `ఛార్జీలు, ఉద్గారాల వెనుక ${sources} ప్రచురిత మూలాలు, ప్రతి ప్రయాణంలో పేరుతో`],
  labelsTitle: "నిజాయితీ లేబుళ్లు",
  labels: ["ప్రతి అంచనాకు ~₹ అంచనా", "\"అంచనా ట్రాఫిక్\" — ఎప్పుడూ లైవ్ కాదు", "నమూనా సహప్రయాణికులకు \"డెమో డేటా — కల్పితం\"", "ఏ మార్గాన్నీ \"సురక్షితం\" అనం: తక్కువ ప్రమాద ఎంపికలు, కారణం చూపిస్తాం"],
  privacyTitle: "గోప్యత",
  privacy: ["API కీలు సర్వర్‌లోనే; బ్రౌజర్‌కు రహస్యం ఏదీ రాదు", "మీరు రాసేదాన్ని మేము లాగ్ చేయం; ఎర్రర్ లాగ్‌లో చిన్న సందేశం మాత్రమే", "ఎంపికలు, దాచిన ప్రయాణాలు మీ బ్రౌజర్‌లోనే"],
  health: "లైవ్ సిస్టమ్ తనిఖీ",
  tryIt: "ఏ ప్రయాణంలోనైనా “మేము దీన్ని ఎలా లెక్కించామంటే” తెరవండి",
};

const mr: TrustCopy = {
  title: "SmartJourney कसे ठरवते",
  kicker: "विश्वास आणि पद्धत",
  heading: "तुम्ही",
  headingEm: "तपासू शकाल असे आकडे",
  lede: "SmartJourney हा भारतात फिरण्यासाठी निःपक्ष पंच आहे. कोड काय ठरवतो, AI काय करतो, ते किती अचूक आहे आणि काही बिघडल्यास काय होते, ते इथे आहे.",
  splitTitle: "हिशोब कोडने · शब्द AI ने",
  codeTitle: "कोड ठरवतो",
  code: ["प्रत्येक भाडे, प्रकाशित मीटर दर आणि भाडे टप्प्यांवरून", "प्रत्येक मिनिट, रस्त्याचे अंतर आणि वेळेनुसार अंदाजे वाहतुकीवरून", "प्रत्येक ग्रॅम CO₂, प्रति किमी उत्सर्जनावरून", "क्रमवारी: कोणत्याही प्रवासावर उघडता येणारा तोललेला गुण", "बजेट, बेरीज आणि भाड्याची वाटणी"],
  aiTitle: "AI फक्त",
  ai: ["तुमचा संदेश (इंग्रजी, हिंदी किंवा हिंग्लिश) ठरावीक रचनेत वाचतो", "कोडने दिलेल्या तथ्यांवरूनच एका ओळीचे कारण लिहितो", "प्रत्येक AI उत्तर तपासले जाते; तथ्यांबाहेरचा आकडा असल्यास कारण काढून टाकले जाते"],
  evalTitle: "आमच्या स्वतःच्या चाचणी संचावर मोजले",
  evalLede: (cases, written) => `इंग्रजी, हिंग्लिश आणि हिंदीत ${cases} हाताने लिहिलेल्या विनंत्या, योग्य उत्तरे आधी लिहिलेली (${written}). प्रत्येक विनंती परत येते त्या AI-विना पार्सरवर मोजले.`,
  fields: "माहिती अचूक वाचली",
  messages: "संदेश पूर्ण अचूक",
  fieldNames: { city: "शहर", days: "दिवस", budgetInr: "बजेट", partySize: "लोक", departAt: "वेळ", preference: "पसंती", safety: "सुरक्षा", womenOnlyCompanions: "फक्त महिला" },
  missesTitle: "अजून चुकते ते",
  missLine: (field, got, expected) => `${field}: वाचले ${got}, हवे ${expected}`,
  evalNote: "हे AI-विना निकाल आहेत; थेट AI पार्सर प्रत्येक विनंतीवर याच रचनेने तपासला जातो.",
  fallbackTitle: "काही बिघडले तरी ॲप चालू राहते",
  fallback: [
    { title: "AI मंद किंवा बंद", body: "सर्व पुरवठादारांमध्ये 18 सेकंदांपर्यंत, मग नियमाधारित पार्सर आणि तयार कारणे." },
    { title: "मार्गदर्शन बंद", body: "आधी जतन केलेले रस्ते अंतर, मग OSRM, मग सरळ अंतर × वळण घटक, नेहमी लेबलसह." },
    { title: "हवामान नाही", body: "पावसाच्या नियमाशिवाय क्रमवारी, आणि तसे सांगितले जाते." },
  ],
  dataTitle: "आकडे कशावर आधारित",
  data: (cities, priced, landmarks, sources) => [`Plan आणि Move साठी ${cities} शहरे, ${priced} शहरांची स्वतःची भाडे तालिका`, `मेट्रो आणि थांबा अंतरासह ${landmarks} ठिकाणे`, `भाडे आणि उत्सर्जनामागे ${sources} प्रकाशित स्रोत, प्रत्येक प्रवासावर नावासह`],
  labelsTitle: "प्रामाणिक लेबल",
  labels: ["प्रत्येक अंदाजावर ~₹ अंदाज", "\"अंदाजे वाहतूक\" — कधीही थेट नाही", "नमुना सहप्रवाशांवर \"डेमो डेटा — काल्पनिक\"", "कोणत्याही मार्गाला \"सुरक्षित\" म्हणत नाही: कमी जोखमीचे पर्याय आणि कारण दाखवतो"],
  privacyTitle: "गोपनीयता",
  privacy: ["API की सर्व्हरवरच राहतात; ब्राउझरमध्ये काहीही गुप्त जात नाही", "तुम्ही लिहिलेले आम्ही लॉग करत नाही; त्रुटी लॉगमध्ये फक्त छोटा संदेश", "पसंती आणि जतन केलेल्या सहली तुमच्या ब्राउझरमध्येच"],
  health: "थेट सिस्टम तपासणी",
  tryIt: "कोणत्याही प्रवासावर “आम्ही हे कसे काढले” उघडा",
};

export const TRUST_COPY: Record<Locale, TrustCopy> = { en, hi, kn, ta, te, mr };
