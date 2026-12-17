import type { Locale } from "@/i18n/config";

/** Copy for the cheapest-by-vehicle table, the fare check and the budget explorer. */
export interface FareCopy {
  board: {
    title: string;
    lede: string;
    cover: string;
    once: string;
    back: string;
    month: string;
    cheapest: string;
    fastest: string;
    free: string;
    each: (fare: string) => string;
    cheaperAt: (inr: string, at: string) => string;
    missing: string;
    note: string;
  };
  check: {
    title: string;
    lede: string;
    vehicle: string;
    quoted: string;
    button: string;
    below: string;
    fair: string;
    above: (over: string) => string;
    farAbove: (over: string) => string;
    expected: (range: string) => string;
    say: (range: string) => string;
    failed: string;
  };
  reach: {
    title: (inr: string) => string;
    lede: (from: string, at: string) => string;
    budget: string;
    count: (n: number, total: number) => string;
    none: string;
    more: (n: number) => string;
    failed: string;
  };
}

export const FARE_COPY: Record<Locale, FareCopy> = {
  en: {
    board: {
      title: "Cheapest fare for every vehicle",
      lede: "The lowest fare we can find on this trip for each way to travel.",
      cover: "Show the cost of",
      once: "One way",
      back: "Return",
      month: "Month of commuting",
      cheapest: "Cheapest ride",
      fastest: "Fastest",
      free: "Free",
      each: (fare) => `${fare} each`,
      cheaperAt: (inr, at) => `About ${inr} less around ${at}`,
      missing: "No ride in our data for this trip",
      note: "Return and monthly totals repeat this fare: 2 trips a day, 22 working days. Passes and discounts aren't included.",
    },
    check: {
      title: "Is this fare fair?",
      lede: "Enter what the driver asked for.",
      vehicle: "Vehicle",
      quoted: "Quoted fare in ₹",
      button: "Check fare",
      below: "Below our estimate. Check that it covers the whole trip.",
      fair: "In line with our estimate.",
      above: (over) => `About ${over} above our estimate.`,
      farAbove: (over) => `About ${over} above our estimate. Ask for the meter or compare another ride.`,
      expected: (range) => `We'd expect ${range} for this trip.`,
      say: (range) => `You could say: “Bhaiya, it's usually ${range}. Shall we go by the meter?”`,
      failed: "Couldn't check this fare. Try again in a moment.",
    },
    reach: {
      title: (inr) => `Where can ${inr} take me?`,
      lede: (from, at) => `Places you can reach from ${from}, leaving at ${at}. Tap one to compare rides.`,
      budget: "Fare budget",
      count: (n, total) => `${n} of ${total} places fit`,
      none: "No places fit this budget. Try a little more.",
      more: (n) => `Show ${n} more`,
      failed: "Couldn't load places for this budget. Try again in a moment.",
    },
  },
  hi: {
    board: {
      title: "हर वाहन का सबसे सस्ता किराया",
      lede: "इस यात्रा के लिए हर साधन का सबसे कम किराया जो हमें मिला।",
      cover: "खर्च दिखाएँ",
      once: "एक तरफ़",
      back: "आना-जाना",
      month: "महीने भर का सफ़र",
      cheapest: "सबसे सस्ती सवारी",
      fastest: "सबसे तेज़",
      free: "मुफ़्त",
      each: (fare) => `प्रति व्यक्ति ${fare}`,
      cheaperAt: (inr, at) => `${at} के आसपास लगभग ${inr} कम`,
      missing: "इस यात्रा के लिए हमारे डेटा में कोई सवारी नहीं",
      note: "आने-जाने और महीने का कुल खर्च इसी किराए को दोहराकर निकाला है: दिन में 2 यात्राएँ, 22 कार्य दिवस। पास और छूट शामिल नहीं हैं।",
    },
    check: {
      title: "क्या यह किराया सही है?",
      lede: "ड्राइवर ने जो किराया माँगा, वह लिखें।",
      vehicle: "वाहन",
      quoted: "माँगा गया किराया (₹)",
      button: "किराया जाँचें",
      below: "हमारे अनुमान से कम है। पूछ लें कि यह पूरी यात्रा का किराया है।",
      fair: "हमारे अनुमान के मुताबिक़ है।",
      above: (over) => `हमारे अनुमान से लगभग ${over} ज़्यादा।`,
      farAbove: (over) => `हमारे अनुमान से लगभग ${over} ज़्यादा। मीटर से चलने को कहें या दूसरी सवारी देखें।`,
      expected: (range) => `इस यात्रा का अनुमानित किराया ${range} है।`,
      say: (range) => `आप कह सकते हैं: “भैया, आमतौर पर ${range} लगते हैं। मीटर से चलेंगे?”`,
      failed: "किराया नहीं जाँच पाए। थोड़ी देर में फिर कोशिश करें।",
    },
    reach: {
      title: (inr) => `${inr} में कहाँ जा सकते हैं?`,
      lede: (from, at) => `${from} से ${at} बजे निकलकर आप इन जगहों तक पहुँच सकते हैं। सवारियों की तुलना के लिए किसी पर टैप करें।`,
      budget: "किराए का बजट",
      count: (n, total) => `${total} में से ${n} जगहें बजट में`,
      none: "इस बजट में कोई जगह नहीं। थोड़ा बढ़ाकर देखें।",
      more: (n) => `${n} और दिखाएँ`,
      failed: "इस बजट की जगहें लोड नहीं हुईं। थोड़ी देर में फिर कोशिश करें।",
    },
  },
  kn: {
    board: {
      title: "ಪ್ರತಿ ವಾಹನದ ಅತಿ ಕಡಿಮೆ ದರ",
      lede: "ಈ ಪ್ರಯಾಣಕ್ಕೆ ಪ್ರತಿ ಸಾರಿಗೆಯಲ್ಲಿ ನಮಗೆ ಸಿಕ್ಕ ಅತಿ ಕಡಿಮೆ ದರ.",
      cover: "ವೆಚ್ಚ ತೋರಿಸಿ",
      once: "ಒಂದು ಕಡೆ",
      back: "ಹೋಗಿ ಬರಲು",
      month: "ತಿಂಗಳ ಓಡಾಟ",
      cheapest: "ಅತಿ ಅಗ್ಗದ ಸವಾರಿ",
      fastest: "ಅತಿ ವೇಗ",
      free: "ಉಚಿತ",
      each: (fare) => `ತಲಾ ${fare}`,
      cheaperAt: (inr, at) => `${at} ಸುಮಾರಿಗೆ ಅಂದಾಜು ${inr} ಕಡಿಮೆ`,
      missing: "ಈ ಪ್ರಯಾಣಕ್ಕೆ ನಮ್ಮ ಡೇಟಾದಲ್ಲಿ ಸವಾರಿ ಇಲ್ಲ",
      note: "ಹೋಗಿ ಬರುವ ಮತ್ತು ತಿಂಗಳ ಮೊತ್ತ ಇದೇ ದರವನ್ನು ಆಧರಿಸಿದೆ: ದಿನಕ್ಕೆ 2 ಪ್ರಯಾಣ, 22 ಕೆಲಸದ ದಿನಗಳು. ಪಾಸ್ ಮತ್ತು ರಿಯಾಯಿತಿ ಸೇರಿಲ್ಲ.",
    },
    check: {
      title: "ಈ ದರ ಸರಿಯೇ?",
      lede: "ಚಾಲಕರು ಕೇಳಿದ ದರವನ್ನು ನಮೂದಿಸಿ.",
      vehicle: "ವಾಹನ",
      quoted: "ಕೇಳಿದ ದರ (₹)",
      button: "ದರ ಪರಿಶೀಲಿಸಿ",
      below: "ನಮ್ಮ ಅಂದಾಜಿಗಿಂತ ಕಡಿಮೆ. ಇದು ಪೂರ್ಣ ಪ್ರಯಾಣದ ದರವೇ ಎಂದು ಕೇಳಿ.",
      fair: "ನಮ್ಮ ಅಂದಾಜಿಗೆ ಹೊಂದುತ್ತದೆ.",
      above: (over) => `ನಮ್ಮ ಅಂದಾಜಿಗಿಂತ ಸುಮಾರು ${over} ಹೆಚ್ಚು.`,
      farAbove: (over) => `ನಮ್ಮ ಅಂದಾಜಿಗಿಂತ ಸುಮಾರು ${over} ಹೆಚ್ಚು. ಮೀಟರ್ ಹಾಕಲು ಕೇಳಿ ಅಥವಾ ಬೇರೆ ಸವಾರಿ ನೋಡಿ.`,
      expected: (range) => `ಈ ಪ್ರಯಾಣಕ್ಕೆ ಅಂದಾಜು ದರ ${range}.`,
      say: (range) => `ನೀವು ಹೀಗೆ ಹೇಳಬಹುದು: “ಅಣ್ಣಾ, ಸಾಮಾನ್ಯವಾಗಿ ${range} ಆಗುತ್ತದೆ. ಮೀಟರ್ ಹಾಕ್ತೀರಾ?”`,
      failed: "ದರ ಪರಿಶೀಲಿಸಲು ಆಗಲಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಪ್ರಯತ್ನಿಸಿ.",
    },
    reach: {
      title: (inr) => `${inr}ಗೆ ಎಲ್ಲಿಗೆ ಹೋಗಬಹುದು?`,
      lede: (from, at) => `${from}ನಿಂದ ${at}ಕ್ಕೆ ಹೊರಟರೆ ತಲುಪಬಹುದಾದ ಸ್ಥಳಗಳು. ಸವಾರಿ ಹೋಲಿಸಲು ಒಂದನ್ನು ಒತ್ತಿ.`,
      budget: "ದರದ ಬಜೆಟ್",
      count: (n, total) => `${total}ರಲ್ಲಿ ${n} ಸ್ಥಳಗಳು ಬಜೆಟ್‌ನಲ್ಲಿವೆ`,
      none: "ಈ ಬಜೆಟ್‌ಗೆ ಯಾವ ಸ್ಥಳವೂ ಇಲ್ಲ. ಸ್ವಲ್ಪ ಹೆಚ್ಚಿಸಿ ನೋಡಿ.",
      more: (n) => `ಇನ್ನೂ ${n} ತೋರಿಸಿ`,
      failed: "ಈ ಬಜೆಟ್‌ನ ಸ್ಥಳಗಳು ಲೋಡ್ ಆಗಲಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಪ್ರಯತ್ನಿಸಿ.",
    },
  },
  ta: {
    board: {
      title: "ஒவ்வொரு வாகனத்தின் மலிவான கட்டணம்",
      lede: "இந்தப் பயணத்திற்கு ஒவ்வொரு வழியிலும் நாங்கள் கண்ட குறைந்த கட்டணம்.",
      cover: "செலவைக் காட்டு",
      once: "ஒரு வழி",
      back: "போக வர",
      month: "ஒரு மாதப் பயணம்",
      cheapest: "மலிவான பயணம்",
      fastest: "மிக வேகம்",
      free: "இலவசம்",
      each: (fare) => `ஒருவருக்கு ${fare}`,
      cheaperAt: (inr, at) => `${at} அளவில் சுமார் ${inr} குறைவு`,
      missing: "இந்தப் பயணத்திற்கு எங்கள் தரவில் வாகனம் இல்லை",
      note: "போக வர மற்றும் மாத மொத்தம் இதே கட்டணத்தின் அடிப்படையில்: நாளுக்கு 2 பயணங்கள், 22 வேலை நாட்கள். பாஸ், தள்ளுபடி சேர்க்கப்படவில்லை.",
    },
    check: {
      title: "இந்தக் கட்டணம் நியாயமா?",
      lede: "ஓட்டுநர் கேட்ட தொகையை உள்ளிடவும்.",
      vehicle: "வாகனம்",
      quoted: "கேட்ட கட்டணம் (₹)",
      button: "கட்டணத்தைச் சரிபார்",
      below: "எங்கள் மதிப்பீட்டை விடக் குறைவு. இது முழுப் பயணத்திற்கா என்று கேளுங்கள்.",
      fair: "எங்கள் மதிப்பீட்டுடன் பொருந்துகிறது.",
      above: (over) => `எங்கள் மதிப்பீட்டை விட சுமார் ${over} அதிகம்.`,
      farAbove: (over) => `எங்கள் மதிப்பீட்டை விட சுமார் ${over} அதிகம். மீட்டர் போடச் சொல்லுங்கள் அல்லது வேறு வாகனத்தைப் பாருங்கள்.`,
      expected: (range) => `இந்தப் பயணத்திற்கு எதிர்பார்க்கும் கட்டணம் ${range}.`,
      say: (range) => `இப்படிச் சொல்லலாம்: “அண்ணா, வழக்கமாக ${range} ஆகும். மீட்டர் போடலாமா?”`,
      failed: "கட்டணத்தைச் சரிபார்க்க முடியவில்லை. சிறிது நேரத்தில் மீண்டும் முயலவும்.",
    },
    reach: {
      title: (inr) => `${inr}-ல் எங்கே போகலாம்?`,
      lede: (from, at) => `${from} இலிருந்து ${at} மணிக்குக் கிளம்பினால் சென்றடையக்கூடிய இடங்கள். ஒப்பிட ஒன்றைத் தட்டவும்.`,
      budget: "கட்டண பட்ஜெட்",
      count: (n, total) => `${total} இடங்களில் ${n} பட்ஜெட்டுக்குள்`,
      none: "இந்த பட்ஜெட்டில் எந்த இடமும் இல்லை. சற்று உயர்த்திப் பாருங்கள்.",
      more: (n) => `மேலும் ${n} காட்டு`,
      failed: "இந்த பட்ஜெட்டுக்கான இடங்கள் ஏற்றப்படவில்லை. சிறிது நேரத்தில் மீண்டும் முயலவும்.",
    },
  },
  te: {
    board: {
      title: "ప్రతి వాహనానికి అతి తక్కువ ఛార్జీ",
      lede: "ఈ ప్రయాణానికి ప్రతి మార్గంలో మాకు దొరికిన అతి తక్కువ ఛార్జీ.",
      cover: "ఖర్చు చూపించు",
      once: "ఒక వైపు",
      back: "రానూపోనూ",
      month: "నెల రోజుల ప్రయాణం",
      cheapest: "అతి చౌక ప్రయాణం",
      fastest: "అతి వేగం",
      free: "ఉచితం",
      each: (fare) => `ఒక్కొక్కరికి ${fare}`,
      cheaperAt: (inr, at) => `${at} ప్రాంతంలో సుమారు ${inr} తక్కువ`,
      missing: "ఈ ప్రయాణానికి మా డేటాలో వాహనం లేదు",
      note: "రానూపోనూ, నెల మొత్తాలు ఇదే ఛార్జీ ఆధారంగా: రోజుకు 2 ప్రయాణాలు, 22 పని దినాలు. పాస్‌లు, తగ్గింపులు చేర్చలేదు.",
    },
    check: {
      title: "ఈ ఛార్జీ సరైనదేనా?",
      lede: "డ్రైవర్ అడిగిన మొత్తాన్ని రాయండి.",
      vehicle: "వాహనం",
      quoted: "అడిగిన ఛార్జీ (₹)",
      button: "ఛార్జీ సరిచూడండి",
      below: "మా అంచనా కంటే తక్కువ. ఇది మొత్తం ప్రయాణానికేనా అని అడగండి.",
      fair: "మా అంచనాకు సరిపోతుంది.",
      above: (over) => `మా అంచనా కంటే సుమారు ${over} ఎక్కువ.`,
      farAbove: (over) => `మా అంచనా కంటే సుమారు ${over} ఎక్కువ. మీటర్ వేయమని అడగండి లేదా వేరే వాహనం చూడండి.`,
      expected: (range) => `ఈ ప్రయాణానికి అంచనా ఛార్జీ ${range}.`,
      say: (range) => `ఇలా చెప్పవచ్చు: “అన్నా, మామూలుగా ${range} అవుతుంది. మీటర్ మీద వెళ్దామా?”`,
      failed: "ఛార్జీ సరిచూడలేకపోయాం. కాసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.",
    },
    reach: {
      title: (inr) => `${inr}తో ఎక్కడికి వెళ్లొచ్చు?`,
      lede: (from, at) => `${from} నుంచి ${at}కి బయలుదేరితే చేరుకోగల ప్రదేశాలు. పోల్చడానికి ఒకదాన్ని నొక్కండి.`,
      budget: "ఛార్జీ బడ్జెట్",
      count: (n, total) => `${total}లో ${n} ప్రదేశాలు బడ్జెట్‌లో ఉన్నాయి`,
      none: "ఈ బడ్జెట్‌లో ఏ ప్రదేశం లేదు. కొంచెం పెంచి చూడండి.",
      more: (n) => `మరో ${n} చూపించు`,
      failed: "ఈ బడ్జెట్‌కు ప్రదేశాలు లోడ్ కాలేదు. కాసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.",
    },
  },
  mr: {
    board: {
      title: "प्रत्येक वाहनाचे सर्वात स्वस्त भाडे",
      lede: "या प्रवासासाठी प्रत्येक साधनाचे आम्हाला मिळालेले सर्वात कमी भाडे.",
      cover: "खर्च दाखवा",
      once: "एकेरी",
      back: "जाऊन-येऊन",
      month: "महिनाभराचा प्रवास",
      cheapest: "सर्वात स्वस्त",
      fastest: "सर्वात जलद",
      free: "मोफत",
      each: (fare) => `प्रत्येकी ${fare}`,
      cheaperAt: (inr, at) => `${at} च्या सुमारास अंदाजे ${inr} कमी`,
      missing: "या प्रवासासाठी आमच्या डेटामध्ये वाहन नाही",
      note: "जाऊन-येऊन आणि महिन्याची बेरीज याच भाड्यावर आधारित आहे: दिवसाला 2 फेऱ्या, 22 कामाचे दिवस. पास आणि सवलती धरलेल्या नाहीत.",
    },
    check: {
      title: "हे भाडे योग्य आहे का?",
      lede: "चालकाने मागितलेले भाडे लिहा.",
      vehicle: "वाहन",
      quoted: "मागितलेले भाडे (₹)",
      button: "भाडे तपासा",
      below: "आमच्या अंदाजापेक्षा कमी. हे पूर्ण प्रवासाचे भाडे आहे का ते विचारा.",
      fair: "आमच्या अंदाजाशी जुळते.",
      above: (over) => `आमच्या अंदाजापेक्षा सुमारे ${over} जास्त.`,
      farAbove: (over) => `आमच्या अंदाजापेक्षा सुमारे ${over} जास्त. मीटरने जायला सांगा किंवा दुसरे वाहन पाहा.`,
      expected: (range) => `या प्रवासाचे अंदाजे भाडे ${range} आहे.`,
      say: (range) => `तुम्ही म्हणू शकता: “दादा, साधारणपणे ${range} होतात. मीटरने जाऊया का?”`,
      failed: "भाडे तपासता आले नाही. थोड्या वेळाने पुन्हा प्रयत्न करा.",
    },
    reach: {
      title: (inr) => `${inr} मध्ये कुठे जाता येईल?`,
      lede: (from, at) => `${from} येथून ${at} वाजता निघाल्यास पोहोचता येणारी ठिकाणे. तुलना करण्यासाठी एकावर टॅप करा.`,
      budget: "भाड्याचे बजेट",
      count: (n, total) => `${total} पैकी ${n} ठिकाणे बजेटमध्ये`,
      none: "या बजेटमध्ये एकही ठिकाण नाही. थोडे वाढवून पाहा.",
      more: (n) => `आणखी ${n} दाखवा`,
      failed: "या बजेटची ठिकाणे लोड झाली नाहीत. थोड्या वेळाने पुन्हा प्रयत्न करा.",
    },
  },
};
