import type { Locale } from "@/i18n/config";

/** Copy for saved trips and the signed-in account page. */
export interface SavedCopy {
  account: string;
  signedInAs: (name: string) => string;
  synced: string;
  signOut: string;
  save: string;
  saved: string;
  title: string;
  empty: string;
  note: string;
  guestNote: string;
  open: string;
  remove: (trip: string) => string;
  unavailable: string;
}

export const SAVED_COPY: Record<Locale, SavedCopy> = {
  en: {
    account: "Your account",
    signedInAs: (name) => `Signed in as ${name}`,
    synced: "Your saved trips, bucket list, packing list and Explore home city are kept in your account and appear wherever you sign in.",
    signOut: "Sign out",
    save: "Save this trip",
    saved: "Trip saved ✓",
    title: "Saved trips",
    empty: "No saved trips yet. Plan one and tap “Save this trip”.",
    note: "Opening a trip plans it again, so places and prices may change a little.",
    guestNote: "These are saved on this device only. Sign in to keep them in your account.",
    open: "Open",
    remove: (trip) => `Remove ${trip}`,
    unavailable: "Accounts are temporarily unavailable. Please try again.",
  },
  hi: {
    account: "आपका खाता",
    signedInAs: (name) => `${name} के रूप में साइन इन हैं`,
    synced: "आपकी सहेजी यात्राएँ, बकेट लिस्ट, पैकिंग लिस्ट और एक्सप्लोर का घर का शहर आपके खाते में रहते हैं और जहाँ भी साइन इन करें, वहाँ दिखते हैं।",
    signOut: "साइन आउट करें",
    save: "यह यात्रा सहेजें",
    saved: "यात्रा सहेजी गई ✓",
    title: "सहेजी गई यात्राएँ",
    empty: "अभी कोई यात्रा सहेजी नहीं है। एक यात्रा बनाएँ और “यह यात्रा सहेजें” पर टैप करें।",
    note: "यात्रा खोलने पर योजना फिर से बनती है, इसलिए जगहें और दाम थोड़े बदल सकते हैं।",
    guestNote: "ये सिर्फ़ इस डिवाइस पर सहेजी हैं। खाते में रखने के लिए साइन इन करें।",
    open: "खोलें",
    remove: (trip) => `${trip} हटाएँ`,
    unavailable: "खाते अभी उपलब्ध नहीं हैं। कृपया फिर कोशिश करें।",
  },
  kn: {
    account: "ನಿಮ್ಮ ಖಾತೆ",
    signedInAs: (name) => `${name} ಆಗಿ ಸೈನ್ ಇನ್ ಆಗಿದ್ದೀರಿ`,
    synced: "ಉಳಿಸಿದ ಪ್ರವಾಸಗಳು, ಬಕೆಟ್ ಪಟ್ಟಿ, ಪ್ಯಾಕಿಂಗ್ ಪಟ್ಟಿ ಮತ್ತು ಎಕ್ಸ್‌ಪ್ಲೋರ್‌ನ ಊರು ನಿಮ್ಮ ಖಾತೆಯಲ್ಲಿರುತ್ತವೆ. ಎಲ್ಲಿ ಸೈನ್ ಇನ್ ಆದರೂ ಕಾಣುತ್ತವೆ.",
    signOut: "ಸೈನ್ ಔಟ್",
    save: "ಈ ಪ್ರವಾಸ ಉಳಿಸಿ",
    saved: "ಪ್ರವಾಸ ಉಳಿಸಲಾಗಿದೆ ✓",
    title: "ಉಳಿಸಿದ ಪ್ರವಾಸಗಳು",
    empty: "ಇನ್ನೂ ಯಾವ ಪ್ರವಾಸವೂ ಉಳಿಸಿಲ್ಲ. ಒಂದನ್ನು ಯೋಜಿಸಿ “ಈ ಪ್ರವಾಸ ಉಳಿಸಿ” ಒತ್ತಿ.",
    note: "ಪ್ರವಾಸ ತೆರೆದಾಗ ಅದನ್ನು ಮತ್ತೆ ಯೋಜಿಸಲಾಗುತ್ತದೆ, ಆದ್ದರಿಂದ ಸ್ಥಳಗಳು ಮತ್ತು ಬೆಲೆಗಳು ಸ್ವಲ್ಪ ಬದಲಾಗಬಹುದು.",
    guestNote: "ಇವು ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ ಇವೆ. ಖಾತೆಯಲ್ಲಿ ಇಡಲು ಸೈನ್ ಇನ್ ಮಾಡಿ.",
    open: "ತೆರೆಯಿರಿ",
    remove: (trip) => `${trip} ತೆಗೆದುಹಾಕಿ`,
    unavailable: "ಖಾತೆಗಳು ಸದ್ಯ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
  },
  ta: {
    account: "உங்கள் கணக்கு",
    signedInAs: (name) => `${name} ஆக உள்நுழைந்துள்ளீர்கள்`,
    synced: "சேமித்த பயணங்கள், பக்கெட் பட்டியல், பேக்கிங் பட்டியல், எக்ஸ்ப்ளோர் சொந்த ஊர் ஆகியவை உங்கள் கணக்கில் இருக்கும். எங்கு உள்நுழைந்தாலும் தெரியும்.",
    signOut: "வெளியேறு",
    save: "இந்தப் பயணத்தைச் சேமி",
    saved: "பயணம் சேமிக்கப்பட்டது ✓",
    title: "சேமித்த பயணங்கள்",
    empty: "இன்னும் பயணம் எதுவும் சேமிக்கவில்லை. ஒன்றைத் திட்டமிட்டு “இந்தப் பயணத்தைச் சேமி” என்பதைத் தட்டவும்.",
    note: "பயணத்தைத் திறக்கும்போது மீண்டும் திட்டமிடப்படும், அதனால் இடங்களும் விலைகளும் சற்று மாறலாம்.",
    guestNote: "இவை இந்தச் சாதனத்தில் மட்டுமே உள்ளன. கணக்கில் வைக்க உள்நுழையவும்.",
    open: "திற",
    remove: (trip) => `${trip} நீக்கு`,
    unavailable: "கணக்குகள் தற்போது கிடைக்கவில்லை. மீண்டும் முயலவும்.",
  },
  te: {
    account: "మీ ఖాతా",
    signedInAs: (name) => `${name}గా సైన్ ఇన్ అయ్యారు`,
    synced: "సేవ్ చేసిన ప్రయాణాలు, బకెట్ లిస్ట్, ప్యాకింగ్ జాబితా, ఎక్స్‌ప్లోర్ సొంత ఊరు మీ ఖాతాలో ఉంటాయి. ఎక్కడ సైన్ ఇన్ అయినా కనిపిస్తాయి.",
    signOut: "సైన్ అవుట్",
    save: "ఈ ప్రయాణాన్ని సేవ్ చేయండి",
    saved: "ప్రయాణం సేవ్ అయింది ✓",
    title: "సేవ్ చేసిన ప్రయాణాలు",
    empty: "ఇంకా ప్రయాణాలు సేవ్ చేయలేదు. ఒకటి ప్లాన్ చేసి “ఈ ప్రయాణాన్ని సేవ్ చేయండి” నొక్కండి.",
    note: "ప్రయాణాన్ని తెరిస్తే మళ్లీ ప్లాన్ అవుతుంది, కాబట్టి ప్రదేశాలు, ధరలు కొద్దిగా మారవచ్చు.",
    guestNote: "ఇవి ఈ పరికరంలో మాత్రమే ఉన్నాయి. ఖాతాలో ఉంచడానికి సైన్ ఇన్ చేయండి.",
    open: "తెరవండి",
    remove: (trip) => `${trip} తీసివేయండి`,
    unavailable: "ఖాతాలు ప్రస్తుతం అందుబాటులో లేవు. మళ్లీ ప్రయత్నించండి.",
  },
  mr: {
    account: "तुमचे खाते",
    signedInAs: (name) => `${name} म्हणून साइन इन आहात`,
    synced: "जतन केलेले प्रवास, बकेट लिस्ट, पॅकिंग यादी आणि एक्सप्लोरमधील घरचे शहर तुमच्या खात्यात राहतात आणि जिथे साइन इन कराल तिथे दिसतात.",
    signOut: "साइन आउट",
    save: "हा प्रवास जतन करा",
    saved: "प्रवास जतन झाला ✓",
    title: "जतन केलेले प्रवास",
    empty: "अजून एकही प्रवास जतन केलेला नाही. एक योजना करा आणि “हा प्रवास जतन करा” वर टॅप करा.",
    note: "प्रवास उघडल्यावर योजना पुन्हा तयार होते, त्यामुळे ठिकाणे आणि किमती थोड्या बदलू शकतात.",
    guestNote: "हे फक्त या डिव्हाइसवर जतन आहेत. खात्यात ठेवण्यासाठी साइन इन करा.",
    open: "उघडा",
    remove: (trip) => `${trip} काढा`,
    unavailable: "खाती सध्या उपलब्ध नाहीत. कृपया पुन्हा प्रयत्न करा.",
  },
};
