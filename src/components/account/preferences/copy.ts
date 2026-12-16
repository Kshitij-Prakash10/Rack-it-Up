import type { Locale } from "@/i18n/config";

/** Copy for the travel-preferences panel and the guest view of /account, one entry per UI language. */
export interface PrefsCopy {
  title: string;
  savedOnDevice: string;
  homeCity: string;
  /** Gets the localized name of the Move screen (nav label). */
  homeCityHint: (move: string) => string;
  noDefault: string;
  night: string;
  nightHint: string;
  nightHigh: string;
  nightStandard: string;
  clear: string;
  saved: string;
  cleared: string;
  storageBlocked: string;
  openMove: string;
  guestTitle: string;
  guestBody: string;
  signIn: string;
  signUp: string;
  accountsOff: string;
  planTrip: string;
}

export const PREFS_COPY: Record<Locale, PrefsCopy> = {
  en: {
    title: "Travel preferences",
    savedOnDevice: "Saved on this device only — not on your account, and never sent to our servers.",
    homeCity: "Home city",
    homeCityHint: (move) => `${move} opens on this city.`,
    noDefault: "No default",
    night: "Night travel",
    nightHint: "Night rules after 21:00: long walks excluded, late buses rank lower.",
    nightHigh: "Night rules on",
    nightStandard: "Standard ranking",
    clear: "Clear preferences",
    saved: "Saved on this device.",
    cleared: "Preferences cleared.",
    storageBlocked: "This browser is blocking storage, so preferences can't be saved.",
    openMove: "Compare rides with these defaults",
    guestTitle: "You're browsing as a guest",
    guestBody: "You don't need an account to plan, compare rides or find matches. The preferences below work for guests too.",
    signIn: "Sign in",
    signUp: "Create an account",
    accountsOff: "Accounts are unavailable on this deployment.",
    planTrip: "Plan a trip",
  },
  hi: {
    title: "यात्रा की पसंद",
    savedOnDevice: "सिर्फ़ इसी डिवाइस पर सहेजा गया — आपके खाते में नहीं, और हमारे सर्वर पर कभी नहीं भेजा जाता।",
    homeCity: "अपना शहर",
    homeCityHint: (move) => `${move} इसी शहर से खुलेगा।`,
    noDefault: "कोई डिफ़ॉल्ट नहीं",
    night: "रात की यात्रा",
    nightHint: "21:00 के बाद रात के नियम: लंबी पैदल दूरी हटाई जाती है, देर रात की बसें नीचे रहती हैं।",
    nightHigh: "रात के नियम चालू",
    nightStandard: "सामान्य रैंकिंग",
    clear: "पसंद मिटाएँ",
    saved: "इस डिवाइस पर सहेजा गया।",
    cleared: "पसंद मिटा दी गई।",
    storageBlocked: "यह ब्राउज़र स्टोरेज रोक रहा है, इसलिए पसंद सहेजी नहीं जा सकती।",
    openMove: "इन डिफ़ॉल्ट के साथ सवारियाँ तुलना करें",
    guestTitle: "आप मेहमान के रूप में देख रहे हैं",
    guestBody: "ट्रिप प्लान करने, सवारियाँ तुलना करने या साथी ढूँढने के लिए खाते की ज़रूरत नहीं है। नीचे दी गई पसंद मेहमानों के लिए भी काम करती है।",
    signIn: "साइन इन करें",
    signUp: "खाता बनाएँ",
    accountsOff: "इस डिप्लॉयमेंट पर खाते उपलब्ध नहीं हैं।",
    planTrip: "ट्रिप प्लान करें",
  },
  kn: {
    title: "ಪ್ರಯಾಣದ ಆದ್ಯತೆಗಳು",
    savedOnDevice: "ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ ಉಳಿಸಲಾಗಿದೆ — ನಿಮ್ಮ ಖಾತೆಯಲ್ಲಿ ಅಲ್ಲ, ನಮ್ಮ ಸರ್ವರ್‌ಗಳಿಗೆ ಎಂದಿಗೂ ಕಳುಹಿಸುವುದಿಲ್ಲ.",
    homeCity: "ನಿಮ್ಮ ನಗರ",
    homeCityHint: (move) => `${move} ಈ ನಗರದಲ್ಲಿ ತೆರೆಯುತ್ತದೆ.`,
    noDefault: "ಡೀಫಾಲ್ಟ್ ಇಲ್ಲ",
    night: "ರಾತ್ರಿ ಪ್ರಯಾಣ",
    nightHint: "21:00 ನಂತರ ರಾತ್ರಿ ನಿಯಮಗಳು: ದೂರದ ನಡಿಗೆ ಹೊರಗಿಡಲಾಗುತ್ತದೆ, ತಡರಾತ್ರಿ ಬಸ್‌ಗಳು ಕೆಳಗಿನ ಸ್ಥಾನದಲ್ಲಿ.",
    nightHigh: "ರಾತ್ರಿ ನಿಯಮಗಳು ಆನ್",
    nightStandard: "ಸಾಮಾನ್ಯ ಶ್ರೇಣಿ",
    clear: "ಆದ್ಯತೆಗಳನ್ನು ಅಳಿಸಿ",
    saved: "ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ.",
    cleared: "ಆದ್ಯತೆಗಳನ್ನು ಅಳಿಸಲಾಗಿದೆ.",
    storageBlocked: "ಈ ಬ್ರೌಸರ್ ಸ್ಟೋರೇಜ್ ತಡೆಯುತ್ತಿದೆ, ಆದ್ದರಿಂದ ಆದ್ಯತೆಗಳನ್ನು ಉಳಿಸಲಾಗುವುದಿಲ್ಲ.",
    openMove: "ಈ ಡೀಫಾಲ್ಟ್‌ಗಳೊಂದಿಗೆ ಸವಾರಿಗಳನ್ನು ಹೋಲಿಸಿ",
    guestTitle: "ನೀವು ಅತಿಥಿಯಾಗಿ ಬಳಸುತ್ತಿದ್ದೀರಿ",
    guestBody: "ಪ್ರವಾಸ ಯೋಜಿಸಲು, ಸವಾರಿಗಳನ್ನು ಹೋಲಿಸಲು ಅಥವಾ ಜೊತೆಗಾರರನ್ನು ಹುಡುಕಲು ಖಾತೆ ಬೇಕಿಲ್ಲ. ಕೆಳಗಿನ ಆದ್ಯತೆಗಳು ಅತಿಥಿಗಳಿಗೂ ಕೆಲಸ ಮಾಡುತ್ತವೆ.",
    signIn: "ಸೈನ್ ಇನ್",
    signUp: "ಖಾತೆ ರಚಿಸಿ",
    accountsOff: "ಈ ನಿಯೋಜನೆಯಲ್ಲಿ ಖಾತೆಗಳು ಲಭ್ಯವಿಲ್ಲ.",
    planTrip: "ಪ್ರವಾಸ ಯೋಜಿಸಿ",
  },
  ta: {
    title: "பயண விருப்பங்கள்",
    savedOnDevice: "இந்தச் சாதனத்தில் மட்டும் சேமிக்கப்பட்டது — உங்கள் கணக்கில் அல்ல, எங்கள் சர்வர்களுக்கு ஒருபோதும் அனுப்பப்படாது.",
    homeCity: "உங்கள் நகரம்",
    homeCityHint: (move) => `${move} இந்த நகரத்தில் திறக்கும்.`,
    noDefault: "இயல்புநிலை இல்லை",
    night: "இரவுப் பயணம்",
    nightHint: "21:00க்குப் பிறகு இரவு விதிகள்: நீண்ட நடை தவிர்க்கப்படும், தாமதப் பேருந்துகள் கீழே வரிசைப்படுத்தப்படும்.",
    nightHigh: "இரவு விதிகள் இயக்கத்தில்",
    nightStandard: "வழக்கமான வரிசை",
    clear: "விருப்பங்களை அழி",
    saved: "இந்தச் சாதனத்தில் சேமிக்கப்பட்டது.",
    cleared: "விருப்பங்கள் அழிக்கப்பட்டன.",
    storageBlocked: "இந்த உலாவி சேமிப்பகத்தைத் தடுக்கிறது, அதனால் விருப்பங்களைச் சேமிக்க முடியாது.",
    openMove: "இந்த இயல்புநிலைகளுடன் பயணங்களை ஒப்பிடுக",
    guestTitle: "நீங்கள் விருந்தினராகப் பயன்படுத்துகிறீர்கள்",
    guestBody: "பயணம் திட்டமிட, பயணங்களை ஒப்பிட அல்லது துணைப் பயணிகளைக் கண்டறிய கணக்கு தேவையில்லை. கீழே உள்ள விருப்பங்கள் விருந்தினர்களுக்கும் வேலை செய்யும்.",
    signIn: "உள்நுழை",
    signUp: "கணக்கை உருவாக்கு",
    accountsOff: "இந்த வெளியீட்டில் கணக்குகள் கிடைக்கவில்லை.",
    planTrip: "பயணம் திட்டமிடு",
  },
  te: {
    title: "ప్రయాణ ప్రాధాన్యతలు",
    savedOnDevice: "ఈ పరికరంలో మాత్రమే సేవ్ చేయబడింది — మీ ఖాతాలో కాదు, మా సర్వర్‌లకు ఎప్పుడూ పంపబడదు.",
    homeCity: "మీ నగరం",
    homeCityHint: (move) => `${move} ఈ నగరంతో తెరుచుకుంటుంది.`,
    noDefault: "డిఫాల్ట్ లేదు",
    night: "రాత్రి ప్రయాణం",
    nightHint: "21:00 తర్వాత రాత్రి నియమాలు: ఎక్కువ నడక మినహాయించబడుతుంది, ఆలస్యపు బస్సులు కింది స్థానంలో ఉంటాయి.",
    nightHigh: "రాత్రి నియమాలు ఆన్",
    nightStandard: "సాధారణ ర్యాంకింగ్",
    clear: "ప్రాధాన్యతలను తొలగించు",
    saved: "ఈ పరికరంలో సేవ్ చేయబడింది.",
    cleared: "ప్రాధాన్యతలు తొలగించబడ్డాయి.",
    storageBlocked: "ఈ బ్రౌజర్ స్టోరేజ్‌ను అడ్డుకుంటోంది, కాబట్టి ప్రాధాన్యతలను సేవ్ చేయలేము.",
    openMove: "ఈ డిఫాల్ట్‌లతో ప్రయాణాలను పోల్చండి",
    guestTitle: "మీరు అతిథిగా బ్రౌజ్ చేస్తున్నారు",
    guestBody: "ట్రిప్ ప్లాన్ చేయడానికి, ప్రయాణాలను పోల్చడానికి లేదా తోటి ప్రయాణికులను కనుగొనడానికి ఖాతా అవసరం లేదు. కింది ప్రాధాన్యతలు అతిథులకూ పనిచేస్తాయి.",
    signIn: "సైన్ ఇన్",
    signUp: "ఖాతా సృష్టించండి",
    accountsOff: "ఈ డిప్లాయ్‌మెంట్‌లో ఖాతాలు అందుబాటులో లేవు.",
    planTrip: "ట్రిప్ ప్లాన్ చేయండి",
  },
  mr: {
    title: "प्रवासाच्या आवडी",
    savedOnDevice: "फक्त या डिव्हाइसवर जतन केले — तुमच्या खात्यात नाही, आणि आमच्या सर्व्हरवर कधीच पाठवले जात नाही.",
    homeCity: "तुमचे शहर",
    homeCityHint: (move) => `${move} या शहरापासून उघडेल.`,
    noDefault: "डीफॉल्ट नाही",
    night: "रात्रीचा प्रवास",
    nightHint: "21:00 नंतर रात्रीचे नियम: लांब चालणे वगळले जाते, उशिराच्या बस खाली क्रमांकावर.",
    nightHigh: "रात्रीचे नियम सुरू",
    nightStandard: "सामान्य क्रमवारी",
    clear: "आवडी पुसा",
    saved: "या डिव्हाइसवर जतन केले.",
    cleared: "आवडी पुसल्या.",
    storageBlocked: "हा ब्राउझर स्टोरेज रोखत आहे, त्यामुळे आवडी जतन करता येत नाहीत.",
    openMove: "या डीफॉल्टसह प्रवासांची तुलना करा",
    guestTitle: "तुम्ही पाहुणे म्हणून वापरत आहात",
    guestBody: "ट्रिप आखण्यासाठी, प्रवासांची तुलना करण्यासाठी किंवा सहप्रवासी शोधण्यासाठी खात्याची गरज नाही. खालील आवडी पाहुण्यांसाठीही चालतात.",
    signIn: "साइन इन करा",
    signUp: "खाते तयार करा",
    accountsOff: "या डिप्लॉयमेंटवर खाती उपलब्ध नाहीत.",
    planTrip: "ट्रिप आखा",
  },
};
