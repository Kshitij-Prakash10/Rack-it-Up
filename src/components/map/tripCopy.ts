import type { Locale } from "@/i18n/config";

/** Copy for the Plan page's trip map. Shared map strings come from MAP_COPY. */
export interface TripMapCopy {
  title: string;
  pickDay: string;
  hint: string;
}

export const TRIP_MAP_COPY: Record<Locale, TripMapCopy> = {
  en: { title: "Your trip on the map", pickDay: "Day on the map", hint: "Numbers match the plan below." },
  hi: { title: "नक्शे पर आपकी यात्रा", pickDay: "नक्शे पर दिन", hint: "नंबर नीचे की योजना से मेल खाते हैं।" },
  kn: { title: "ನಕ್ಷೆಯಲ್ಲಿ ನಿಮ್ಮ ಪ್ರವಾಸ", pickDay: "ನಕ್ಷೆಯಲ್ಲಿನ ದಿನ", hint: "ಸಂಖ್ಯೆಗಳು ಕೆಳಗಿನ ಯೋಜನೆಗೆ ಹೊಂದುತ್ತವೆ." },
  ta: { title: "வரைபடத்தில் உங்கள் பயணம்", pickDay: "வரைபடத்தில் உள்ள நாள்", hint: "எண்கள் கீழே உள்ள திட்டத்துடன் பொருந்தும்." },
  te: { title: "మ్యాప్‌లో మీ ప్రయాణం", pickDay: "మ్యాప్‌లో రోజు", hint: "నంబర్లు కింది ప్లాన్‌తో సరిపోతాయి." },
  mr: { title: "नकाशावर तुमचा प्रवास", pickDay: "नकाशावरील दिवस", hint: "क्रमांक खालील योजनेशी जुळतात." },
};
