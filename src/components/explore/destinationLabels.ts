import type { Locale } from "@/i18n/config";

type Labels = {
  plan: string;
  transport: string;
  discovery: string;
  region: string;
  suggestedFrom: string;
  filter: string;
  empty: string;
  heritage: string;
  nature: string;
  beach: string;
  spiritual: string;
  market: string;
  transitHub: string;
  primaryMode: string;
  secondaryModes: string;
  jumpToState: string;
  planDestination: string;
  findRide: string;
  saveToBucket: string;
  savedInBucket: string;
  bestSeasonLabel: string;
};

export const destinationLabels: Record<Locale, Labels> = {
  en: {
    plan: "Itinerary available",
    transport: "Ride estimates",
    discovery: "Explore only",
    region: "Pricing region",
    suggestedFrom: "Suggested start",
    filter: "Filter destinations",
    empty: "No destinations match this filter.",
    heritage: "Heritage",
    nature: "Nature",
    beach: "Beaches",
    spiritual: "Spiritual",
    market: "Markets",
    transitHub: "Transit hub",
    primaryMode: "Destination discovery",
    secondaryModes: "Interactive modes",
    jumpToState: "Jump to a state or UT",
    planDestination: "Plan this destination",
    findRide: "Find a ride",
    saveToBucket: "Save to bucket list",
    savedInBucket: "Saved in bucket list",
    bestSeasonLabel: "Best season",
  },
  hi: {
    plan: "यात्रा योजना उपलब्ध",
    transport: "किराये का अनुमान",
    discovery: "केवल जानकारी",
    region: "किराया क्षेत्र",
    suggestedFrom: "सुझाया गया शुरुआती स्थान",
    filter: "गंतव्य फ़िल्टर करें",
    empty: "इस फ़िल्टर से कोई गंतव्य नहीं मिला।",
    heritage: "विरासत",
    nature: "प्रकृति",
    beach: "समुद्र तट",
    spiritual: "आध्यात्मिक",
    market: "बाज़ार",
    transitHub: "ट्रांज़िट हब",
    primaryMode: "गंतव्य खोज",
    secondaryModes: "इंटरैक्टिव मोड",
    jumpToState: "राज्य या केंद्रशासित प्रदेश चुनें",
    planDestination: "इस जगह की योजना बनाएं",
    findRide: "सवारी खोजें",
    saveToBucket: "बकेट लिस्ट में सहेजें",
    savedInBucket: "बकेट लिस्ट में सहेजा गया",
    bestSeasonLabel: "सही मौसम",
  },
  kn: {
    plan: "ಪ್ರಯಾಣ ಯೋಜನೆ ಲಭ್ಯ",
    transport: "ಅಂದಾಜು ಪ್ರಯಾಣ ದರ",
    discovery: "ಮಾಹಿತಿ ಮಾತ್ರ",
    region: "ದರ ಪ್ರದೇಶ",
    suggestedFrom: "ಸೂಚಿಸಿದ ಆರಂಭ ಸ್ಥಳ",
    filter: "ಗಮ್ಯಸ್ಥಾನಗಳನ್ನು ಫಿಲ್ಟರ್ ಮಾಡಿ",
    empty: "ಈ ಫಿಲ್ಟರ್‌ಗೆ ಹೊಂದುವ ಗಮ್ಯಸ್ಥಾನಗಳಿಲ್ಲ.",
    heritage: "ಪರಂಪರೆ",
    nature: "ಪ್ರಕೃತಿ",
    beach: "ಕಡಲತೀರಗಳು",
    spiritual: "ಆಧ್ಯಾತ್ಮಿಕ",
    market: "ಮಾರುಕಟ್ಟೆ",
    transitHub: "ಸಾರಿಗೆ ಕೇಂದ್ರ",
    primaryMode: "ಗಮ್ಯಸ್ಥಾನ ಅನ್ವೇಷಣೆ",
    secondaryModes: "ಇಂಟರಾಕ್ಟಿವ್ ಮೋಡ್‌ಗಳು",
    jumpToState: "ರಾಜ್ಯ ಅಥವಾ ಕೇಂದ್ರಾಡಳಿತ ಪ್ರದೇಶ ಆಯ್ಕೆಮಾಡಿ",
    planDestination: "ಈ ಸ್ಥಳವನ್ನು ಯೋಜಿಸಿ",
    findRide: "ಸವಾರಿ ಹುಡುಕಿ",
    saveToBucket: "ಬಕೆಟ್ ಪಟ್ಟಿಗೆ ಉಳಿಸಿ",
    savedInBucket: "ಬಕೆಟ್ ಪಟ್ಟಿಯಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ",
    bestSeasonLabel: "ಉತ್ತಮ ಋತು",
  },
  ta: {
    plan: "பயணத்திட்டம் கிடைக்கும்",
    transport: "பயணக் கட்டண மதிப்பீடுகள்",
    discovery: "தகவல் மட்டும்",
    region: "கட்டணப் பகுதி",
    suggestedFrom: "பரிந்துரைக்கும் தொடக்க இடம்",
    filter: "இலக்குகளை வடிகட்டவும்",
    empty: "இந்த வடிகட்டிக்குப் பொருந்தும் இடங்கள் இல்லை.",
    heritage: "பாரம்பரியம்",
    nature: "இயற்கை",
    beach: "கடற்கரைகள்",
    spiritual: "ஆன்மிகம்",
    market: "சந்தை",
    transitHub: "போக்குவரத்து மையம்",
    primaryMode: "இலக்கு தேடல்",
    secondaryModes: "ஊடாடும் முறைகள்",
    jumpToState: "மாநிலம் அல்லது யூனியன் பிரதேசத்தைத் தேர்வுசெய்க",
    planDestination: "இந்த இடத்தைத் திட்டமிடு",
    findRide: "சவாரி தேடு",
    saveToBucket: "பட்டியலில் சேமி",
    savedInBucket: "பட்டியலில் சேமிக்கப்பட்டது",
    bestSeasonLabel: "சிறந்த பருவம்",
  },
  te: {
    plan: "యాత్ర ప్రణాళిక అందుబాటులో ఉంది",
    transport: "ప్రయాణ ఛార్జీల అంచనా",
    discovery: "సమాచారం మాత్రమే",
    region: "ఛార్జీల ప్రాంతం",
    suggestedFrom: "సూచించిన ప్రారంభ స్థలం",
    filter: "గమ్యస్థానాలను ఫిల్టర్ చేయండి",
    empty: "ఈ ఫిల్టర్‌కు సరిపోయే గమ్యస్థానాలు లేవు.",
    heritage: "వారసత్వం",
    nature: "ప్రకృతి",
    beach: "సముద్రతీరాలు",
    spiritual: "ఆధ్యాత్మికం",
    market: "మార్కెట్",
    transitHub: "రవాణా కేంద్రం",
    primaryMode: "గమ్యస్థాన అన్వేషణ",
    secondaryModes: "ఇంటరాక్టివ్ మోడ్‌లు",
    jumpToState: "రాష్ట్రం లేదా కేంద్రపాలిత ప్రాంతాన్ని ఎంచుకోండి",
    planDestination: "ఈ గమ్యస్థానాన్ని ప్లాన్ చేయండి",
    findRide: "రైడ్ కనుగొనండి",
    saveToBucket: "బకెట్ జాబితాలో సేవ్ చేయండి",
    savedInBucket: "బకెట్ జాబితాలో సేవ్ చేయబడింది",
    bestSeasonLabel: "ఉత్తమ సీజన్",
  },
  mr: {
    plan: "सहल योजना उपलब्ध",
    transport: "प्रवासभाड्याचा अंदाज",
    discovery: "फक्त माहिती",
    region: "भाडे क्षेत्र",
    suggestedFrom: "सुचवलेले सुरुवातीचे ठिकाण",
    filter: "गंतव्ये फिल्टर करा",
    empty: "या फिल्टरशी जुळणारी गंतव्ये नाहीत.",
    heritage: "वारसा",
    nature: "निसर्ग",
    beach: "समुद्रकिनारे",
    spiritual: "आध्यात्मिक",
    market: "बाजारपेठ",
    transitHub: "वाहतूक केंद्र",
    primaryMode: "गंतव्य शोध",
    secondaryModes: "इंटरॲक्टिव्ह मोड्स",
    jumpToState: "राज्य किंवा केंद्रशासित प्रदेश निवडा",
    planDestination: "या ठिकाणाची योजना करा",
    findRide: "प्रवास शोधा",
    saveToBucket: "बकेट लिस्टमध्‍ये जतन करा",
    savedInBucket: "बकेट लिस्टमध्‍ये जतन केले",
    bestSeasonLabel: "उत्तम हंगाम",
  },
};

export function categoryLabel(labels: Labels, category?: string): string | null {
  if (!category) return null;
  if (category === "heritage") return labels.heritage;
  if (category === "nature") return labels.nature;
  if (category === "beach") return labels.beach;
  if (category === "spiritual") return labels.spiritual;
  if (category === "market") return labels.market;
  if (category === "transport") return labels.transitHub;
  return null;
}
