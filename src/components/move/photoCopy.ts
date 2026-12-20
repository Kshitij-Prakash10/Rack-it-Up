import type { Locale } from "@/i18n/config";

export interface PhotoCopy {
  title: string;
  lede: string;
  pick: string;
  sample: string;
  sampleNote: string;
  reading: string;
  read: string;
  kinds: Record<"meter" | "app_quote" | "fare_chart" | "ticket" | "receipt" | "other", string>;
  liveBadge: string;
  sampleBadge: string;
  reasons: Record<"unreadable" | "no_amount" | "not_a_ride" | "vehicle_unavailable", string>;
  unavailable: string;
  failed: string;
  tooBig: string;
  privacy: string;
  split: string;
}

const en: PhotoCopy = {
  title: "📸 Or snap the meter",
  lede: "Photograph a meter, an app quote or a fare chart. AI reads the printed fare; our code checks it against the estimate for this trip.",
  pick: "Take or upload a photo",
  sample: "Try a sample photo",
  sampleNote: "Sample image made for the demo",
  reading: "Reading the photo…",
  read: "Read from the photo",
  kinds: { meter: "Meter", app_quote: "App quote", fare_chart: "Fare chart", ticket: "Ticket", receipt: "Receipt", other: "Photo" },
  liveBadge: "Read by AI",
  sampleBadge: "Saved reading (AI offline)",
  reasons: {
    unreadable: "We couldn't read a fare in this photo. Try a sharper, closer shot.",
    no_amount: "No single fare is visible in this photo. Type the amount above instead.",
    not_a_ride: "This doesn't look like an auto or cab fare, so there's nothing to check.",
    vehicle_unavailable: "We have no estimate for that vehicle on this trip.",
  },
  unavailable: "Photo reading is unavailable right now. Type the amount above instead.",
  failed: "Couldn't check this photo. Please try again.",
  tooBig: "That image is too large. Try a smaller photo.",
  privacy: "The photo is only used to read the fare. It isn't saved.",
  split: "AI reads the numbers · code decides the verdict",
};

export const PHOTO_COPY: Record<Locale, PhotoCopy> = {
  en,
  hi: {
    title: "📸 या मीटर की फ़ोटो लें",
    lede: "मीटर, ऐप कोट या किराया चार्ट की फ़ोटो लें। AI छपा किराया पढ़ता है; हमारा कोड उसे इस यात्रा के अनुमान से मिलाता है।",
    pick: "फ़ोटो लें या अपलोड करें",
    sample: "नमूना फ़ोटो आज़माएँ",
    sampleNote: "डेमो के लिए बनाई गई नमूना तस्वीर",
    reading: "फ़ोटो पढ़ी जा रही है…",
    read: "फ़ोटो से पढ़ा गया",
    kinds: { meter: "मीटर", app_quote: "ऐप कोट", fare_chart: "किराया चार्ट", ticket: "टिकट", receipt: "रसीद", other: "फ़ोटो" },
    liveBadge: "AI ने पढ़ा",
    sampleBadge: "सहेजा गया पाठ (AI ऑफ़लाइन)",
    reasons: {
      unreadable: "इस फ़ोटो में किराया नहीं पढ़ पाए। पास से साफ़ फ़ोटो लें।",
      no_amount: "इस फ़ोटो में कोई एक किराया नहीं दिखता। ऊपर रक़म लिखें।",
      not_a_ride: "यह ऑटो या कैब का किराया नहीं लगता, इसलिए जाँचने को कुछ नहीं।",
      vehicle_unavailable: "इस यात्रा पर उस वाहन का हमारे पास अनुमान नहीं है।",
    },
    unavailable: "अभी फ़ोटो पढ़ना उपलब्ध नहीं है। ऊपर रक़म लिखें।",
    failed: "फ़ोटो जाँच नहीं पाए। फिर कोशिश करें।",
    tooBig: "तस्वीर बहुत बड़ी है। छोटी फ़ोटो आज़माएँ।",
    privacy: "फ़ोटो सिर्फ़ किराया पढ़ने के लिए है। इसे सहेजा नहीं जाता।",
    split: "AI अंक पढ़ता है · फ़ैसला कोड करता है",
  },
  kn: {
    title: "📸 ಅಥವಾ ಮೀಟರ್ ಫೋಟೋ ತೆಗೆಯಿರಿ",
    lede: "ಮೀಟರ್, ಆ್ಯಪ್ ದರ ಅಥವಾ ದರ ಪಟ್ಟಿಯ ಫೋಟೋ ತೆಗೆಯಿರಿ. AI ಮುದ್ರಿತ ದರ ಓದುತ್ತದೆ; ನಮ್ಮ ಕೋಡ್ ಈ ಪ್ರಯಾಣದ ಅಂದಾಜಿನೊಂದಿಗೆ ಹೋಲಿಸುತ್ತದೆ.",
    pick: "ಫೋಟೋ ತೆಗೆಯಿರಿ ಅಥವಾ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ",
    sample: "ಮಾದರಿ ಫೋಟೋ ಪ್ರಯತ್ನಿಸಿ",
    sampleNote: "ಡೆಮೊಗಾಗಿ ಮಾಡಿದ ಮಾದರಿ ಚಿತ್ರ",
    reading: "ಫೋಟೋ ಓದಲಾಗುತ್ತಿದೆ…",
    read: "ಫೋಟೋದಿಂದ ಓದಿದ್ದು",
    kinds: { meter: "ಮೀಟರ್", app_quote: "ಆ್ಯಪ್ ದರ", fare_chart: "ದರ ಪಟ್ಟಿ", ticket: "ಟಿಕೆಟ್", receipt: "ರಸೀದಿ", other: "ಫೋಟೋ" },
    liveBadge: "AI ಓದಿದೆ",
    sampleBadge: "ಉಳಿಸಿದ ಓದು (AI ಆಫ್‌ಲೈನ್)",
    reasons: {
      unreadable: "ಈ ಫೋಟೋದಲ್ಲಿ ದರ ಓದಲಾಗಲಿಲ್ಲ. ಹತ್ತಿರದ ಸ್ಪಷ್ಟ ಫೋಟೋ ತೆಗೆಯಿರಿ.",
      no_amount: "ಈ ಫೋಟೋದಲ್ಲಿ ಒಂದೇ ದರ ಕಾಣುವುದಿಲ್ಲ. ಮೇಲೆ ಮೊತ್ತ ಬರೆಯಿರಿ.",
      not_a_ride: "ಇದು ಆಟೋ ಅಥವಾ ಕ್ಯಾಬ್ ದರದಂತೆ ಕಾಣುವುದಿಲ್ಲ.",
      vehicle_unavailable: "ಈ ಪ್ರಯಾಣದಲ್ಲಿ ಆ ವಾಹನಕ್ಕೆ ನಮ್ಮಲ್ಲಿ ಅಂದಾಜು ಇಲ್ಲ.",
    },
    unavailable: "ಈಗ ಫೋಟೋ ಓದುವುದು ಲಭ್ಯವಿಲ್ಲ. ಮೇಲೆ ಮೊತ್ತ ಬರೆಯಿರಿ.",
    failed: "ಫೋಟೋ ಪರಿಶೀಲಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    tooBig: "ಚಿತ್ರ ತುಂಬಾ ದೊಡ್ಡದು. ಚಿಕ್ಕ ಫೋಟೋ ಪ್ರಯತ್ನಿಸಿ.",
    privacy: "ಫೋಟೋವನ್ನು ದರ ಓದಲು ಮಾತ್ರ ಬಳಸುತ್ತೇವೆ. ಉಳಿಸುವುದಿಲ್ಲ.",
    split: "AI ಅಂಕೆ ಓದುತ್ತದೆ · ತೀರ್ಮಾನ ಕೋಡ್‌ನದು",
  },
  ta: {
    title: "📸 அல்லது மீட்டரைப் படம் எடுங்கள்",
    lede: "மீட்டர், செயலி கட்டணம் அல்லது கட்டண அட்டவணையைப் படம் எடுங்கள். AI அச்சிட்ட கட்டணத்தைப் படிக்கிறது; எங்கள் குறியீடு இந்தப் பயணத்தின் மதிப்பீட்டுடன் ஒப்பிடுகிறது.",
    pick: "படம் எடு அல்லது பதிவேற்று",
    sample: "மாதிரிப் படத்தை முயலுங்கள்",
    sampleNote: "டெமோவுக்காக உருவாக்கிய மாதிரிப் படம்",
    reading: "படம் படிக்கப்படுகிறது…",
    read: "படத்திலிருந்து படித்தது",
    kinds: { meter: "மீட்டர்", app_quote: "செயலி கட்டணம்", fare_chart: "கட்டண அட்டவணை", ticket: "டிக்கெட்", receipt: "ரசீது", other: "படம்" },
    liveBadge: "AI படித்தது",
    sampleBadge: "சேமித்த வாசிப்பு (AI இல்லை)",
    reasons: {
      unreadable: "இந்தப் படத்தில் கட்டணத்தைப் படிக்க முடியவில்லை. அருகில் தெளிவாக எடுங்கள்.",
      no_amount: "இந்தப் படத்தில் ஒரு கட்டணம் தெரியவில்லை. மேலே தொகையை உள்ளிடுங்கள்.",
      not_a_ride: "இது ஆட்டோ அல்லது கேப் கட்டணம் போலத் தெரியவில்லை.",
      vehicle_unavailable: "இந்தப் பயணத்தில் அந்த வாகனத்துக்கு எங்களிடம் மதிப்பீடு இல்லை.",
    },
    unavailable: "இப்போது படம் படிக்க இயலாது. மேலே தொகையை உள்ளிடுங்கள்.",
    failed: "படத்தைச் சரிபார்க்க முடியவில்லை. மீண்டும் முயலுங்கள்.",
    tooBig: "படம் மிகப் பெரியது. சிறிய படத்தை முயலுங்கள்.",
    privacy: "கட்டணத்தைப் படிக்க மட்டுமே படம் பயன்படும். சேமிக்கப்படாது.",
    split: "AI எண்களைப் படிக்கிறது · முடிவு குறியீட்டுடையது",
  },
  te: {
    title: "📸 లేదా మీటర్ ఫోటో తీయండి",
    lede: "మీటర్, యాప్ కోట్ లేదా ఛార్జీల పట్టిక ఫోటో తీయండి. AI ముద్రించిన ఛార్జీ చదువుతుంది; మా కోడ్ ఈ ప్రయాణ అంచనాతో పోలుస్తుంది.",
    pick: "ఫోటో తీయండి లేదా అప్‌లోడ్ చేయండి",
    sample: "నమూనా ఫోటో ప్రయత్నించండి",
    sampleNote: "డెమో కోసం చేసిన నమూనా చిత్రం",
    reading: "ఫోటో చదువుతోంది…",
    read: "ఫోటో నుంచి చదివింది",
    kinds: { meter: "మీటర్", app_quote: "యాప్ కోట్", fare_chart: "ఛార్జీల పట్టిక", ticket: "టికెట్", receipt: "రసీదు", other: "ఫోటో" },
    liveBadge: "AI చదివింది",
    sampleBadge: "సేవ్ చేసిన రీడింగ్ (AI ఆఫ్‌లైన్)",
    reasons: {
      unreadable: "ఈ ఫోటోలో ఛార్జీ చదవలేకపోయాం. దగ్గరగా స్పష్టంగా తీయండి.",
      no_amount: "ఈ ఫోటోలో ఒకే ఛార్జీ కనిపించడం లేదు. పైన మొత్తం రాయండి.",
      not_a_ride: "ఇది ఆటో లేదా క్యాబ్ ఛార్జీలా లేదు.",
      vehicle_unavailable: "ఈ ప్రయాణంలో ఆ వాహనానికి మా దగ్గర అంచనా లేదు.",
    },
    unavailable: "ప్రస్తుతం ఫోటో చదవడం అందుబాటులో లేదు. పైన మొత్తం రాయండి.",
    failed: "ఫోటో తనిఖీ చేయలేకపోయాం. మళ్లీ ప్రయత్నించండి.",
    tooBig: "చిత్రం చాలా పెద్దది. చిన్న ఫోటో ప్రయత్నించండి.",
    privacy: "ఫోటోను ఛార్జీ చదవడానికే వాడతాం. సేవ్ చేయం.",
    split: "AI అంకెలు చదువుతుంది · నిర్ణయం కోడ్‌దే",
  },
  mr: {
    title: "📸 किंवा मीटरचा फोटो घ्या",
    lede: "मीटर, ॲप कोट किंवा भाडे तक्त्याचा फोटो घ्या. AI छापलेले भाडे वाचते; आमचा कोड या प्रवासाच्या अंदाजाशी तुलना करतो.",
    pick: "फोटो घ्या किंवा अपलोड करा",
    sample: "नमुना फोटो वापरून पाहा",
    sampleNote: "डेमोसाठी बनवलेले नमुना चित्र",
    reading: "फोटो वाचत आहे…",
    read: "फोटोतून वाचलेले",
    kinds: { meter: "मीटर", app_quote: "ॲप कोट", fare_chart: "भाडे तक्ता", ticket: "तिकीट", receipt: "पावती", other: "फोटो" },
    liveBadge: "AI ने वाचले",
    sampleBadge: "जतन केलेले वाचन (AI ऑफलाइन)",
    reasons: {
      unreadable: "या फोटोत भाडे वाचता आले नाही. जवळून स्पष्ट फोटो घ्या.",
      no_amount: "या फोटोत एकच भाडे दिसत नाही. वर रक्कम लिहा.",
      not_a_ride: "हे रिक्षा किंवा कॅबचे भाडे वाटत नाही.",
      vehicle_unavailable: "या प्रवासावर त्या वाहनाचा आमच्याकडे अंदाज नाही.",
    },
    unavailable: "सध्या फोटो वाचणे उपलब्ध नाही. वर रक्कम लिहा.",
    failed: "फोटो तपासता आला नाही. पुन्हा प्रयत्न करा.",
    tooBig: "चित्र खूप मोठे आहे. लहान फोटो वापरा.",
    privacy: "फोटो फक्त भाडे वाचण्यासाठी वापरतो. तो जतन होत नाही.",
    split: "AI आकडे वाचते · निर्णय कोडचा",
  },
};
