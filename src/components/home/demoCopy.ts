import type { Locale } from "@/i18n/config";

/** The one-tap example on the front page. Priya is the fictional traveller from the README and the demo. */
export interface DemoCopy {
  kicker: string;
  story: string;
  open: string;
}

export const DEMO_COPY: Record<Locale, DemoCopy> = {
  en: { kicker: "Try an example", story: "Priya, 20, lands at Bengaluru airport at 10 pm with ₹3,000 for two days.", open: "See Priya's plan" },
  hi: { kicker: "एक उदाहरण देखें", story: "20 साल की प्रिया रात 10 बजे बेंगलुरु एयरपोर्ट पर उतरती हैं, दो दिन के लिए ₹3,000 के साथ।", open: "प्रिया की योजना देखें" },
  kn: { kicker: "ಒಂದು ಉದಾಹರಣೆ ನೋಡಿ", story: "20 ವರ್ಷದ ಪ್ರಿಯಾ ರಾತ್ರಿ 10 ಗಂಟೆಗೆ ಬೆಂಗಳೂರು ವಿಮಾನ ನಿಲ್ದಾಣಕ್ಕೆ ಬರುತ್ತಾರೆ, ಎರಡು ದಿನಕ್ಕೆ ₹3,000 ಇದೆ.", open: "ಪ್ರಿಯಾ ಅವರ ಯೋಜನೆ ನೋಡಿ" },
  ta: { kicker: "ஒரு எடுத்துக்காட்டு", story: "20 வயது பிரியா இரவு 10 மணிக்கு பெங்களூரு விமான நிலையத்தில் இறங்குகிறார், இரண்டு நாட்களுக்கு ₹3,000 உடன்.", open: "பிரியாவின் திட்டத்தைப் பார்க்கவும்" },
  te: { kicker: "ఒక ఉదాహరణ చూడండి", story: "20 ఏళ్ల ప్రియ రాత్రి 10 గంటలకు బెంగళూరు విమానాశ్రయంలో దిగుతుంది, రెండు రోజులకు ₹3,000తో.", open: "ప్రియ ప్లాన్ చూడండి" },
  mr: { kicker: "एक उदाहरण पाहा", story: "20 वर्षांची प्रिया रात्री 10 वाजता बेंगळुरू विमानतळावर उतरते, दोन दिवसांसाठी ₹3,000 घेऊन.", open: "प्रियाची योजना पाहा" },
};
