import type { Locale } from "@/i18n/config";

/**
 * Receipt-only UI copy, typed per locale. Everything else on the receipt
 * (totals labels, day names, slots, modes, "~₹ est.", attribution) reuses the
 * app's existing messages so wording stays in one place.
 */
export interface ReceiptCopy {
  /** Button in the totals card and the receipt heading. */
  open: string;
  /** Tooltips (`title`); the visible label stays the accessible name. */
  openAria: string;
  heading: string;
  close: string;
  print: string;
  printAria: string;
  copy: string;
  copyAria: string;
  share: string;
  shareAria: string;
  copied: string;
  shared: string;
  copyFailed: string;
  city: string;
  days: string;
  party: string;
  budget: string;
  status: string;
  co2: string;
  /** Per-person share of the plan's own total, rounded up; only shown for groups. */
  perHead: (people: number) => string;
  perHeadNote: string;
  /** What the receipt is (and is not). */
  disclaimer: string;
  attribution: string;
}

const en: ReceiptCopy = {
  open: "Trip receipt",
  openAria: "Open a printable trip receipt",
  heading: "Trip receipt",
  close: "Close receipt",
  print: "Print",
  printAria: "Print the trip receipt",
  copy: "Copy as text",
  copyAria: "Copy the trip receipt as plain text",
  share: "Share",
  shareAria: "Share the trip receipt",
  copied: "Receipt copied. Paste it anywhere.",
  shared: "Receipt shared.",
  copyFailed: "Couldn't copy. Select the receipt text and copy it by hand.",
  city: "City",
  days: "Days",
  party: "People",
  budget: "Budget",
  status: "Budget check",
  co2: "CO2",
  perHead: (people) => `Each of ${people} pays`,
  perHeadNote: "trip total ÷ people, rounded up",
  disclaimer:
    "Not a booking or a bill. Fares marked ~₹ est. are estimates; times and traffic are estimates, not live data. Check fares before you travel.",
  attribution: "Attribution",
};

const hi: ReceiptCopy = {
  open: "ट्रिप रसीद",
  openAria: "छापने लायक ट्रिप रसीद खोलें",
  heading: "ट्रिप रसीद",
  close: "रसीद बंद करें",
  print: "प्रिंट",
  printAria: "ट्रिप रसीद प्रिंट करें",
  copy: "टेक्स्ट कॉपी करें",
  copyAria: "ट्रिप रसीद को सादे टेक्स्ट में कॉपी करें",
  share: "शेयर",
  shareAria: "ट्रिप रसीद शेयर करें",
  copied: "रसीद कॉपी हो गई। कहीं भी पेस्ट करें।",
  shared: "रसीद शेयर हो गई।",
  copyFailed: "कॉपी नहीं हो पाई। रसीद का टेक्स्ट चुनकर खुद कॉपी करें।",
  city: "शहर",
  days: "दिन",
  party: "लोग",
  budget: "बजट",
  status: "बजट जाँच",
  co2: "CO2",
  perHead: (people) => `${people} में से हर एक का हिस्सा`,
  perHeadNote: "कुल ÷ लोग, ऊपर की ओर पूर्णांक",
  disclaimer:
    "यह बुकिंग या बिल नहीं है। ~₹ अनुमान वाले किराए अनुमान हैं; समय और ट्रैफ़िक भी अनुमान हैं, लाइव डेटा नहीं। यात्रा से पहले किराया जाँच लें।",
  attribution: "श्रेय",
};

const kn: ReceiptCopy = {
  open: "ಪ್ರವಾಸ ರಸೀದಿ",
  openAria: "ಮುದ್ರಿಸಬಹುದಾದ ಪ್ರವಾಸ ರಸೀದಿ ತೆರೆಯಿರಿ",
  heading: "ಪ್ರವಾಸ ರಸೀದಿ",
  close: "ರಸೀದಿ ಮುಚ್ಚಿ",
  print: "ಮುದ್ರಿಸಿ",
  printAria: "ಪ್ರವಾಸ ರಸೀದಿ ಮುದ್ರಿಸಿ",
  copy: "ಪಠ್ಯವಾಗಿ ನಕಲಿಸಿ",
  copyAria: "ಪ್ರವಾಸ ರಸೀದಿಯನ್ನು ಸರಳ ಪಠ್ಯವಾಗಿ ನಕಲಿಸಿ",
  share: "ಹಂಚಿಕೊಳ್ಳಿ",
  shareAria: "ಪ್ರವಾಸ ರಸೀದಿ ಹಂಚಿಕೊಳ್ಳಿ",
  copied: "ರಸೀದಿ ನಕಲಾಯಿತು. ಎಲ್ಲಿ ಬೇಕಾದರೂ ಅಂಟಿಸಿ.",
  shared: "ರಸೀದಿ ಹಂಚಲಾಯಿತು.",
  copyFailed: "ನಕಲಿಸಲು ಆಗಲಿಲ್ಲ. ರಸೀದಿ ಪಠ್ಯ ಆಯ್ಕೆ ಮಾಡಿ ಕೈಯಾರೆ ನಕಲಿಸಿ.",
  city: "ನಗರ",
  days: "ದಿನಗಳು",
  party: "ಜನರು",
  budget: "ಬಜೆಟ್",
  status: "ಬಜೆಟ್ ಪರಿಶೀಲನೆ",
  co2: "CO2",
  perHead: (people) => `${people} ಜನರಲ್ಲಿ ಪ್ರತಿಯೊಬ್ಬರ ಪಾಲು`,
  perHeadNote: "ಒಟ್ಟು ÷ ಜನರು, ಮೇಲಕ್ಕೆ ಪೂರ್ಣಾಂಕ",
  disclaimer:
    "ಇದು ಬುಕಿಂಗ್ ಅಥವಾ ಬಿಲ್ ಅಲ್ಲ. ~₹ ಅಂದಾಜು ಎಂದು ಗುರುತಿಸಿದ ದರಗಳು ಅಂದಾಜು; ಸಮಯ ಮತ್ತು ಟ್ರಾಫಿಕ್ ಕೂಡ ಅಂದಾಜು, ಲೈವ್ ಡೇಟಾ ಅಲ್ಲ. ಪ್ರಯಾಣಕ್ಕೆ ಮೊದಲು ದರ ಪರಿಶೀಲಿಸಿ.",
  attribution: "ಕೃಪೆ",
};

const ta: ReceiptCopy = {
  open: "பயண ரசீது",
  openAria: "அச்சிடக்கூடிய பயண ரசீதைத் திறக்கவும்",
  heading: "பயண ரசீது",
  close: "ரசீதை மூடு",
  print: "அச்சிடு",
  printAria: "பயண ரசீதை அச்சிடு",
  copy: "உரையாக நகலெடு",
  copyAria: "பயண ரசீதை எளிய உரையாக நகலெடு",
  share: "பகிர்",
  shareAria: "பயண ரசீதைப் பகிர்",
  copied: "ரசீது நகலெடுக்கப்பட்டது. எங்கும் ஒட்டலாம்.",
  shared: "ரசீது பகிரப்பட்டது.",
  copyFailed: "நகலெடுக்க முடியவில்லை. ரசீது உரையைத் தேர்ந்தெடுத்து கையால் நகலெடுக்கவும்.",
  city: "நகரம்",
  days: "நாட்கள்",
  party: "நபர்கள்",
  budget: "பட்ஜெட்",
  status: "பட்ஜெட் சரிபார்ப்பு",
  co2: "CO2",
  perHead: (people) => `${people} பேரில் ஒவ்வொருவரின் பங்கு`,
  perHeadNote: "மொத்தம் ÷ நபர்கள், மேல்நோக்கி முழுமையாக்கப்பட்டது",
  disclaimer:
    "இது முன்பதிவோ பில்லோ அல்ல. ~₹ மதிப்பீடு எனக் குறித்த கட்டணங்கள் மதிப்பீடுகள்; நேரமும் போக்குவரத்தும் மதிப்பீடுகள், நேரலைத் தரவு அல்ல. பயணத்துக்கு முன் கட்டணத்தைச் சரிபார்க்கவும்.",
  attribution: "நன்றி",
};

const te: ReceiptCopy = {
  open: "ట్రిప్ రసీదు",
  openAria: "ప్రింట్ చేయదగిన ట్రిప్ రసీదు తెరవండి",
  heading: "ట్రిప్ రసీదు",
  close: "రసీదు మూసివేయండి",
  print: "ప్రింట్",
  printAria: "ట్రిప్ రసీదు ప్రింట్ చేయండి",
  copy: "టెక్స్ట్‌గా కాపీ చేయండి",
  copyAria: "ట్రిప్ రసీదును సాదా టెక్స్ట్‌గా కాపీ చేయండి",
  share: "షేర్",
  shareAria: "ట్రిప్ రసీదు షేర్ చేయండి",
  copied: "రసీదు కాపీ అయింది. ఎక్కడైనా పేస్ట్ చేయండి.",
  shared: "రసీదు షేర్ అయింది.",
  copyFailed: "కాపీ కాలేదు. రసీదు టెక్స్ట్ ఎంచుకుని మీరే కాపీ చేయండి.",
  city: "నగరం",
  days: "రోజులు",
  party: "మంది",
  budget: "బడ్జెట్",
  status: "బడ్జెట్ తనిఖీ",
  co2: "CO2",
  perHead: (people) => `${people} మందిలో ఒక్కొక్కరి వాటా`,
  perHeadNote: "మొత్తం ÷ మంది, పైకి రౌండ్ చేసినది",
  disclaimer:
    "ఇది బుకింగ్ లేదా బిల్ కాదు. ~₹ అంచనా అని గుర్తించిన ఛార్జీలు అంచనాలు; సమయం, ట్రాఫిక్ కూడా అంచనాలే, లైవ్ డేటా కాదు. ప్రయాణానికి ముందు ఛార్జీలు చూసుకోండి.",
  attribution: "కృతజ్ఞతలు",
};

const mr: ReceiptCopy = {
  open: "ट्रिप पावती",
  openAria: "छापता येणारी ट्रिप पावती उघडा",
  heading: "ट्रिप पावती",
  close: "पावती बंद करा",
  print: "प्रिंट",
  printAria: "ट्रिप पावती प्रिंट करा",
  copy: "मजकूर म्हणून कॉपी करा",
  copyAria: "ट्रिप पावती साध्या मजकुरात कॉपी करा",
  share: "शेअर",
  shareAria: "ट्रिप पावती शेअर करा",
  copied: "पावती कॉपी झाली. कुठेही पेस्ट करा.",
  shared: "पावती शेअर झाली.",
  copyFailed: "कॉपी झाली नाही. पावतीचा मजकूर निवडून स्वतः कॉपी करा.",
  city: "शहर",
  days: "दिवस",
  party: "लोक",
  budget: "बजेट",
  status: "बजेट तपासणी",
  co2: "CO2",
  perHead: (people) => `${people} पैकी प्रत्येकाचा वाटा`,
  perHeadNote: "एकूण ÷ लोक, वरच्या पूर्णांकात",
  disclaimer:
    "हे बुकिंग किंवा बिल नाही. ~₹ अंदाज अशी खूण असलेली भाडी अंदाजे आहेत; वेळ आणि ट्रॅफिकही अंदाजे, लाइव्ह डेटा नाही. प्रवासापूर्वी भाडे तपासा.",
  attribution: "श्रेय",
};

export const RECEIPT_COPY: Record<Locale, ReceiptCopy> = { en, hi, kn, ta, te, mr };
