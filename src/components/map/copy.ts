import type { Locale } from "@/i18n/config";

/** Map-only copy, typed per locale. Kept beside the map so the shared message files stay untouched. */
export interface MapCopy {
  /** Badge on the line: honest about it not being the road. */
  lineLabel: string;
  /** "~27 km straight-line" */
  straight: (dist: string) => string;
  /** "Road ~34 km · ~52 min est." — only when the caller passes road figures. */
  road: (dist: string | null, time: string | null) => string;
  /** Shown above the schematic when map tiles fail. */
  tilesFailed: string;
  /** Skip link for keyboard users. */
  skip: string;
  /** Screen-reader text alternative for the whole map. */
  summary: (from: string, to: string, dist: string) => string;
  north: string;
  attribution: string;
}

const road = (label: string, est: string) => (dist: string | null, time: string | null) =>
  `${label} ${[dist ? `~${dist}` : null, time ? `~${time}` : null].filter(Boolean).join(" · ")} ${est}`;

export const MAP_COPY: Record<Locale, MapCopy> = {
  en: {
    lineLabel: "Straight line, not the road route",
    straight: (d) => `~${d} straight-line`,
    road: road("Road", "est."),
    tilesFailed: "Map tiles couldn't load — showing a simple sketch.",
    skip: "Skip map",
    summary: (f, t, d) => `Map sketch from ${f} to ${t}, about ${d} in a straight line. The line is not the road route.`,
    north: "N",
    attribution: "Map data © OpenStreetMap contributors",
  },
  hi: {
    lineLabel: "सीधी रेखा, सड़क का रास्ता नहीं",
    straight: (d) => `~${d} सीधी दूरी`,
    road: road("सड़क", "अनुमानित"),
    tilesFailed: "मैप टाइल लोड नहीं हुईं — एक सरल रेखाचित्र दिखा रहे हैं।",
    skip: "मैप छोड़ें",
    summary: (f, t, d) => `${f} से ${t} तक का रेखाचित्र, सीधी रेखा में लगभग ${d}। यह रेखा सड़क का रास्ता नहीं है।`,
    north: "उ",
    attribution: "मैप डेटा © OpenStreetMap contributors",
  },
  kn: {
    lineLabel: "ನೇರ ರೇಖೆ, ರಸ್ತೆ ಮಾರ್ಗವಲ್ಲ",
    straight: (d) => `~${d} ನೇರ ದೂರ`,
    road: road("ರಸ್ತೆ", "ಅಂದಾಜು"),
    tilesFailed: "ನಕ್ಷೆ ಟೈಲ್‌ಗಳು ಲೋಡ್ ಆಗಲಿಲ್ಲ — ಸರಳ ರೇಖಾಚಿತ್ರ ತೋರಿಸುತ್ತಿದ್ದೇವೆ.",
    skip: "ನಕ್ಷೆ ಬಿಟ್ಟುಬಿಡಿ",
    summary: (f, t, d) => `${f} ರಿಂದ ${t} ವರೆಗಿನ ರೇಖಾಚಿತ್ರ, ನೇರ ರೇಖೆಯಲ್ಲಿ ಸುಮಾರು ${d}. ಈ ರೇಖೆ ರಸ್ತೆ ಮಾರ್ಗವಲ್ಲ.`,
    north: "ಉ",
    attribution: "ನಕ್ಷೆ ಡೇಟಾ © OpenStreetMap contributors",
  },
  ta: {
    lineLabel: "நேர்கோடு, சாலை வழி அல்ல",
    straight: (d) => `~${d} நேர்கோட்டு தூரம்`,
    road: road("சாலை", "தோராயம்"),
    tilesFailed: "வரைபட டைல்கள் ஏறவில்லை — எளிய வரைபடம் காட்டப்படுகிறது.",
    skip: "வரைபடத்தைத் தவிர்",
    summary: (f, t, d) => `${f} முதல் ${t} வரை வரைபடம், நேர்கோட்டில் சுமார் ${d}. இந்தக் கோடு சாலை வழி அல்ல.`,
    north: "வ",
    attribution: "வரைபடத் தரவு © OpenStreetMap contributors",
  },
  te: {
    lineLabel: "సరళరేఖ, రోడ్డు మార్గం కాదు",
    straight: (d) => `~${d} సరళరేఖ దూరం`,
    road: road("రోడ్డు", "సుమారుగా"),
    tilesFailed: "మ్యాప్ టైల్స్ లోడ్ కాలేదు — సాధారణ చిత్రం చూపిస్తున్నాం.",
    skip: "మ్యాప్ దాటవేయండి",
    summary: (f, t, d) => `${f} నుండి ${t} వరకు చిత్రం, సరళరేఖలో సుమారు ${d}. ఈ గీత రోడ్డు మార్గం కాదు.`,
    north: "ఉ",
    attribution: "మ్యాప్ డేటా © OpenStreetMap contributors",
  },
  mr: {
    lineLabel: "सरळ रेषा, रस्त्याचा मार्ग नाही",
    straight: (d) => `~${d} सरळ अंतर`,
    road: road("रस्ता", "अंदाजे"),
    tilesFailed: "नकाशाचे टाइल लोड झाले नाहीत — साधे रेखाचित्र दाखवत आहोत.",
    skip: "नकाशा वगळा",
    summary: (f, t, d) => `${f} ते ${t} पर्यंतचे रेखाचित्र, सरळ रेषेत सुमारे ${d}. ही रेषा रस्त्याचा मार्ग नाही.`,
    north: "उ",
    attribution: "नकाशा डेटा © OpenStreetMap contributors",
  },
};
