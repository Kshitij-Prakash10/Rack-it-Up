import type { Locale } from "@/i18n/config";

/** Copy for the Plan page's trip map. Shared map strings come from MAP_COPY. */
export interface TripMapCopy {
  title: string;
  pickDay: string;
  hint: string;
  allDays: string;
  allHint: string;
}

export const TRIP_MAP_COPY: Record<Locale, TripMapCopy> = {
  en: { title: "Your trip on the map", pickDay: "Day on the map", hint: "Numbers match the plan below.", allDays: "All days", allHint: "Pin colours show the day; numbers follow each day’s list." },
  hi: { title: "नक्शे पर आपकी यात्रा", pickDay: "नक्शे पर दिन", hint: "नंबर नीचे की योजना से मेल खाते हैं।", allDays: "सभी दिन", allHint: "पिन का रंग दिन बताता है; नंबर हर दिन की सूची जैसे हैं।" },
  kn: { title: "ನಕ್ಷೆಯಲ್ಲಿ ನಿಮ್ಮ ಪ್ರವಾಸ", pickDay: "ನಕ್ಷೆಯಲ್ಲಿನ ದಿನ", hint: "ಸಂಖ್ಯೆಗಳು ಕೆಳಗಿನ ಯೋಜನೆಗೆ ಹೊಂದುತ್ತವೆ.", allDays: "ಎಲ್ಲಾ ದಿನಗಳು", allHint: "ಪಿನ್ ಬಣ್ಣ ದಿನವನ್ನು ತೋರಿಸುತ್ತದೆ; ಸಂಖ್ಯೆಗಳು ಪ್ರತಿದಿನದ ಪಟ್ಟಿಯಂತೆ." },
  ta: { title: "வரைபடத்தில் உங்கள் பயணம்", pickDay: "வரைபடத்தில் உள்ள நாள்", hint: "எண்கள் கீழே உள்ள திட்டத்துடன் பொருந்தும்.", allDays: "எல்லா நாட்களும்", allHint: "பின் நிறம் நாளைக் காட்டும்; எண்கள் ஒவ்வொரு நாளின் பட்டியலைப் போல." },
  te: { title: "మ్యాప్‌లో మీ ప్రయాణం", pickDay: "మ్యాప్‌లో రోజు", hint: "నంబర్లు కింది ప్లాన్‌తో సరిపోతాయి.", allDays: "అన్ని రోజులు", allHint: "పిన్ రంగు రోజును చూపుతుంది; నంబర్లు ప్రతి రోజు జాబితా ప్రకారం." },
  mr: { title: "नकाशावर तुमचा प्रवास", pickDay: "नकाशावरील दिवस", hint: "क्रमांक खालील योजनेशी जुळतात.", allDays: "सर्व दिवस", allHint: "पिनचा रंग दिवस दाखवतो; क्रमांक प्रत्येक दिवसाच्या यादीप्रमाणे." },
};
