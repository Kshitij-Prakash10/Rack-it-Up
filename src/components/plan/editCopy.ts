import type { Locale } from "@/i18n/config";

export interface EditCopy {
  remove: (title: string) => string;
  removed: (title: string) => string;
  total: (before: string, after: string) => string;
  co2: (before: string, after: string) => string;
  how: string;
  undo: string;
  failed: string;
}

export const EDIT_COPY: Record<Locale, EditCopy> = {
  en: {
    remove: (t) => `Remove ${t} and re-price the trip`,
    removed: (t) => `Removed ${t}`,
    total: (a, b) => `Trip total ${a} → ${b}`,
    co2: (a, b) => `CO₂ ${a} → ${b}`,
    how: "The rides around the gap were rebuilt and every total re-added in code.",
    undo: "Undo",
    failed: "Couldn't update the plan. Nothing was changed.",
  },
  hi: {
    remove: (t) => `${t} हटाएँ और यात्रा का दाम फिर निकालें`,
    removed: (t) => `${t} हटाया गया`,
    total: (a, b) => `कुल खर्च ${a} → ${b}`,
    co2: (a, b) => `CO₂ ${a} → ${b}`,
    how: "बीच की सवारियाँ फिर से बनाई गईं और हर जोड़ कोड ने दोबारा किया।",
    undo: "वापस लें",
    failed: "योजना अपडेट नहीं हो पाई। कुछ नहीं बदला।",
  },
  kn: {
    remove: (t) => `${t} ತೆಗೆದು ಪ್ರಯಾಣದ ದರ ಮತ್ತೆ ಲೆಕ್ಕಿಸಿ`,
    removed: (t) => `${t} ತೆಗೆದುಹಾಕಲಾಗಿದೆ`,
    total: (a, b) => `ಒಟ್ಟು ಖರ್ಚು ${a} → ${b}`,
    co2: (a, b) => `CO₂ ${a} → ${b}`,
    how: "ನಡುವಿನ ಸವಾರಿಗಳನ್ನು ಮತ್ತೆ ರೂಪಿಸಿ ಪ್ರತಿ ಮೊತ್ತವನ್ನು ಕೋಡ್ ಮತ್ತೆ ಕೂಡಿಸಿದೆ.",
    undo: "ರದ್ದುಮಾಡಿ",
    failed: "ಯೋಜನೆ ನವೀಕರಿಸಲಾಗಲಿಲ್ಲ. ಏನೂ ಬದಲಾಗಿಲ್ಲ.",
  },
  ta: {
    remove: (t) => `${t} நீக்கி பயணச் செலவை மீண்டும் கணக்கிடு`,
    removed: (t) => `${t} நீக்கப்பட்டது`,
    total: (a, b) => `மொத்தச் செலவு ${a} → ${b}`,
    co2: (a, b) => `CO₂ ${a} → ${b}`,
    how: "இடைவெளியைச் சுற்றிய சவாரிகள் மீண்டும் அமைக்கப்பட்டு, ஒவ்வொரு கூட்டலும் குறியீட்டால் மீண்டும் செய்யப்பட்டது.",
    undo: "செயல்தவிர்",
    failed: "திட்டத்தைப் புதுப்பிக்க முடியவில்லை. எதுவும் மாறவில்லை.",
  },
  te: {
    remove: (t) => `${t} తీసేసి ప్రయాణ ఖర్చు మళ్లీ లెక్కించండి`,
    removed: (t) => `${t} తీసేశాం`,
    total: (a, b) => `మొత్తం ఖర్చు ${a} → ${b}`,
    co2: (a, b) => `CO₂ ${a} → ${b}`,
    how: "ఖాళీ చుట్టూ ఉన్న రైడ్‌లు మళ్లీ రూపొందించి, ప్రతి మొత్తాన్ని కోడ్ మళ్లీ కూడింది.",
    undo: "రద్దు చేయి",
    failed: "ప్లాన్ అప్‌డేట్ కాలేదు. ఏమీ మారలేదు.",
  },
  mr: {
    remove: (t) => `${t} काढा आणि प्रवासाचा खर्च पुन्हा मोजा`,
    removed: (t) => `${t} काढले`,
    total: (a, b) => `एकूण खर्च ${a} → ${b}`,
    co2: (a, b) => `CO₂ ${a} → ${b}`,
    how: "मधल्या प्रवासांची पुन्हा मांडणी करून प्रत्येक बेरीज कोडने पुन्हा केली.",
    undo: "पूर्ववत करा",
    failed: "योजना अपडेट झाली नाही. काहीही बदलले नाही.",
  },
};
