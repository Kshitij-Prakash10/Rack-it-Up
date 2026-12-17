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
};

export const destinationLabels: Record<Locale, Labels> = {
  en: { plan: "Itinerary available", transport: "Ride estimates", discovery: "Explore only", region: "Pricing region", suggestedFrom: "Suggested start", filter: "Filter destinations", empty: "No destinations match this filter.", heritage: "Heritage", nature: "Nature", beach: "Beaches", spiritual: "Spiritual" },
  hi: { plan: "यात्रा योजना उपलब्ध", transport: "किराये का अनुमान", discovery: "केवल जानकारी", region: "किराया क्षेत्र", suggestedFrom: "सुझाया गया शुरुआती स्थान", filter: "गंतव्य फ़िल्टर करें", empty: "इस फ़िल्टर से कोई गंतव्य नहीं मिला।", heritage: "विरासत", nature: "प्रकृति", beach: "समुद्र तट", spiritual: "आध्यात्मिक" },
  kn: { plan: "ಪ್ರಯಾಣ ಯೋಜನೆ ಲಭ್ಯ", transport: "ಅಂದಾಜು ಪ್ರಯಾಣ ದರ", discovery: "ಮಾಹಿತಿ ಮಾತ್ರ", region: "ದರ ಪ್ರದೇಶ", suggestedFrom: "ಸೂಚಿಸಿದ ಆರಂಭ ಸ್ಥಳ", filter: "ಗಮ್ಯಸ್ಥಾನಗಳನ್ನು ಫಿಲ್ಟರ್ ಮಾಡಿ", empty: "ಈ ಫಿಲ್ಟರ್‌ಗೆ ಹೊಂದುವ ಗಮ್ಯಸ್ಥಾನಗಳಿಲ್ಲ.", heritage: "ಪರಂಪರೆ", nature: "ಪ್ರಕೃತಿ", beach: "ಕಡಲತೀರಗಳು", spiritual: "ಆಧ್ಯಾತ್ಮಿಕ" },
  ta: { plan: "பயணத்திட்டம் கிடைக்கும்", transport: "பயணக் கட்டண மதிப்பீடுகள்", discovery: "தகவல் மட்டும்", region: "கட்டணப் பகுதி", suggestedFrom: "பரிந்துரைக்கும் தொடக்க இடம்", filter: "இலக்குகளை வடிகட்டவும்", empty: "இந்த வடிகட்டிக்குப் பொருந்தும் இடங்கள் இல்லை.", heritage: "பாரம்பரியம்", nature: "இயற்கை", beach: "கடற்கரைகள்", spiritual: "ஆன்மிகம்" },
  te: { plan: "యాత్ర ప్రణాళిక అందుబాటులో ఉంది", transport: "ప్రయాణ ఛార్జీల అంచనా", discovery: "సమాచారం మాత్రమే", region: "ఛార్జీల ప్రాంతం", suggestedFrom: "సూచించిన ప్రారంభ స్థలం", filter: "గమ్యస్థానాలను ఫిల్టర్ చేయండి", empty: "ఈ ఫిల్టర్‌కు సరిపోయే గమ్యస్థానాలు లేవు.", heritage: "వారసత్వం", nature: "ప్రకృతి", beach: "సముద్రతీరాలు", spiritual: "ఆధ్యాత్మికం" },
  mr: { plan: "सहल योजना उपलब्ध", transport: "प्रवासभाड्याचा अंदाज", discovery: "फक्त माहिती", region: "भाडे क्षेत्र", suggestedFrom: "सुचवलेले सुरुवातीचे ठिकाण", filter: "गंतव्ये फिल्टर करा", empty: "या फिल्टरशी जुळणारी गंतव्ये नाहीत.", heritage: "वारसा", nature: "निसर्ग", beach: "समुद्रकिनारे", spiritual: "आध्यात्मिक" },
};
