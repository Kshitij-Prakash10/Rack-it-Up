import type { Locale } from "@/i18n/config";

/** Match-page copy that is local to this component folder (kept here so shared message files stay untouched). */
export interface MatchCopy {
  scopeTitle: string;
  scopeBody: string;
  noContact: string;
  splitHeading: (riders: number) => string;
  soloFare: string;
  sharedFare: string;
  yourShare: string;
  saving: string;
  noSaving: string;
  maybeSaving: string;
  fromMatcher: string;
  cardShare: (riders: number, share: string) => string;
  staleSplit: (riders: number) => string;
  unavailableTitle: string;
  unavailableCity: string;
  unavailableMalformed: string;
  backToMove: string;
  tryDemo: string;
  nobodyNote: string;
}

const en: MatchCopy = {
  scopeTitle: "Bengaluru only · Demo data — fictional",
  scopeBody: "Match is a demo that works only for Bengaluru places. Every profile below is a fictional person.",
  noContact: "No real person is contacted. Requests, reports and blocks stay on this screen.",
  splitHeading: (riders) => `How the fare splits for ${riders} riders`,
  soloFare: "Solo fare",
  sharedFare: "Shared fare (whole ride)",
  yourShare: "Your share",
  saving: "You save",
  noSaving: "No saving",
  maybeSaving: "Not guaranteed",
  fromMatcher: "All four numbers come straight from the matcher's estimate.",
  cardShare: (riders, share) => `In the ${riders}-rider split, your share is ${share}`,
  staleSplit: (riders) => `This split was estimated for ${riders} riders, including someone you blocked. With fewer riders each share would be higher.`,
  unavailableTitle: "Match is only available in Bengaluru for now",
  unavailableCity: "This link is for another city. Match has fictional demo profiles only in Bengaluru, so we won't show matches from the wrong city. You can still compare every way to make this trip in Move.",
  unavailableMalformed: "We couldn't read the places or time in this link. Match works only with Bengaluru places.",
  backToMove: "Back to Move",
  tryDemo: "Try the Bengaluru demo",
  nobodyNote: "No one was contacted — these are fictional demo profiles.",
};

const hi: MatchCopy = {
  scopeTitle: "सिर्फ़ बेंगलुरु · डेमो डेटा — काल्पनिक",
  scopeBody: "साथी एक डेमो है जो सिर्फ़ बेंगलुरु की जगहों के लिए चलता है। नीचे की हर प्रोफ़ाइल एक काल्पनिक व्यक्ति है।",
  noContact: "किसी असली व्यक्ति से संपर्क नहीं किया जाता। अनुरोध, रिपोर्ट और ब्लॉक इसी स्क्रीन पर रहते हैं।",
  splitHeading: (riders) => `${riders} सवारियों में किराया कैसे बँटेगा`,
  soloFare: "अकेले का किराया",
  sharedFare: "साझा किराया (पूरी सवारी)",
  yourShare: "आपका हिस्सा",
  saving: "आपकी बचत",
  noSaving: "कोई बचत नहीं",
  maybeSaving: "पक्की नहीं",
  fromMatcher: "चारों आँकड़े सीधे मैचर के अनुमान से आते हैं।",
  cardShare: (riders, share) => `${riders} सवारियों के बँटवारे में आपका हिस्सा ${share}`,
  staleSplit: (riders) => `यह बँटवारा ${riders} सवारियों के लिए था, जिनमें वह व्यक्ति भी है जिसे आपने ब्लॉक किया। कम सवारियों में हर हिस्सा ज़्यादा होगा।`,
  unavailableTitle: "साथी अभी सिर्फ़ बेंगलुरु में उपलब्ध है",
  unavailableCity: "यह लिंक किसी दूसरे शहर का है। काल्पनिक डेमो प्रोफ़ाइल सिर्फ़ बेंगलुरु में हैं, इसलिए हम गलत शहर के मैच नहीं दिखाएँगे। सफ़र में आप इस यात्रा के सभी तरीकों की तुलना कर सकते हैं।",
  unavailableMalformed: "इस लिंक की जगहें या समय पढ़े नहीं जा सके। साथी सिर्फ़ बेंगलुरु की जगहों के साथ चलता है।",
  backToMove: "सफ़र पर वापस जाएँ",
  tryDemo: "बेंगलुरु डेमो आज़माएँ",
  nobodyNote: "किसी से संपर्क नहीं किया गया — ये काल्पनिक डेमो प्रोफ़ाइल हैं।",
};

const kn: MatchCopy = {
  scopeTitle: "ಬೆಂಗಳೂರು ಮಾತ್ರ · ಡೆಮೊ ಡೇಟಾ — ಕಾಲ್ಪನಿಕ",
  scopeBody: "ಜೊತೆಗಾರರು ಬೆಂಗಳೂರಿನ ಸ್ಥಳಗಳಿಗೆ ಮಾತ್ರ ಕೆಲಸ ಮಾಡುವ ಡೆಮೊ. ಕೆಳಗಿನ ಪ್ರತಿಯೊಂದು ಪ್ರೊಫೈಲ್ ಕಾಲ್ಪನಿಕ ವ್ಯಕ್ತಿ.",
  noContact: "ಯಾವುದೇ ನಿಜವಾದ ವ್ಯಕ್ತಿಯನ್ನು ಸಂಪರ್ಕಿಸುವುದಿಲ್ಲ. ವಿನಂತಿಗಳು, ವರದಿಗಳು ಮತ್ತು ಬ್ಲಾಕ್‌ಗಳು ಈ ಪರದೆಯಲ್ಲೇ ಇರುತ್ತವೆ.",
  splitHeading: (riders) => `${riders} ಸವಾರರಿಗೆ ದರ ಹೇಗೆ ಹಂಚಿಕೆಯಾಗುತ್ತದೆ`,
  soloFare: "ಒಬ್ಬರ ದರ",
  sharedFare: "ಹಂಚಿದ ದರ (ಇಡೀ ಸವಾರಿ)",
  yourShare: "ನಿಮ್ಮ ಪಾಲು",
  saving: "ನಿಮ್ಮ ಉಳಿತಾಯ",
  noSaving: "ಉಳಿತಾಯ ಇಲ್ಲ",
  maybeSaving: "ಖಚಿತವಿಲ್ಲ",
  fromMatcher: "ನಾಲ್ಕೂ ಅಂಕಿಗಳು ನೇರವಾಗಿ ಮ್ಯಾಚರ್‌ನ ಅಂದಾಜಿನಿಂದ ಬರುತ್ತವೆ.",
  cardShare: (riders, share) => `${riders} ಸವಾರರ ಹಂಚಿಕೆಯಲ್ಲಿ ನಿಮ್ಮ ಪಾಲು ${share}`,
  staleSplit: (riders) => `ಈ ಹಂಚಿಕೆಯನ್ನು ${riders} ಸವಾರರಿಗೆ ಅಂದಾಜಿಸಲಾಗಿತ್ತು, ನೀವು ಬ್ಲಾಕ್ ಮಾಡಿದವರೂ ಸೇರಿ. ಕಡಿಮೆ ಸವಾರರಿದ್ದರೆ ಪ್ರತಿ ಪಾಲು ಹೆಚ್ಚಾಗುತ್ತದೆ.`,
  unavailableTitle: "ಜೊತೆಗಾರರು ಸದ್ಯಕ್ಕೆ ಬೆಂಗಳೂರಿನಲ್ಲಿ ಮಾತ್ರ ಲಭ್ಯ",
  unavailableCity: "ಈ ಲಿಂಕ್ ಬೇರೆ ನಗರದ್ದು. ಕಾಲ್ಪನಿಕ ಡೆಮೊ ಪ್ರೊಫೈಲ್‌ಗಳು ಬೆಂಗಳೂರಿನಲ್ಲಿ ಮಾತ್ರ ಇವೆ, ಹಾಗಾಗಿ ತಪ್ಪು ನಗರದ ಮ್ಯಾಚ್‌ಗಳನ್ನು ತೋರಿಸುವುದಿಲ್ಲ. ಪ್ರಯಾಣದಲ್ಲಿ ಈ ಪ್ರಯಾಣದ ಎಲ್ಲ ಆಯ್ಕೆಗಳನ್ನು ಹೋಲಿಸಬಹುದು.",
  unavailableMalformed: "ಈ ಲಿಂಕ್‌ನ ಸ್ಥಳಗಳು ಅಥವಾ ಸಮಯವನ್ನು ಓದಲಾಗಲಿಲ್ಲ. ಜೊತೆಗಾರರು ಬೆಂಗಳೂರಿನ ಸ್ಥಳಗಳೊಂದಿಗೆ ಮಾತ್ರ ಕೆಲಸ ಮಾಡುತ್ತದೆ.",
  backToMove: "ಪ್ರಯಾಣಕ್ಕೆ ಹಿಂತಿರುಗಿ",
  tryDemo: "ಬೆಂಗಳೂರು ಡೆಮೊ ಪ್ರಯತ್ನಿಸಿ",
  nobodyNote: "ಯಾರನ್ನೂ ಸಂಪರ್ಕಿಸಿಲ್ಲ — ಇವು ಕಾಲ್ಪನಿಕ ಡೆಮೊ ಪ್ರೊಫೈಲ್‌ಗಳು.",
};

const ta: MatchCopy = {
  scopeTitle: "பெங்களூரு மட்டும் · டெமோ தரவு — கற்பனை",
  scopeBody: "துணை என்பது பெங்களூரு இடங்களுக்கு மட்டும் இயங்கும் டெமோ. கீழே உள்ள ஒவ்வொரு சுயவிவரமும் கற்பனை நபர்.",
  noContact: "எந்த உண்மையான நபரும் தொடர்பு கொள்ளப்படுவதில்லை. கோரிக்கைகள், புகார்கள், தடைகள் இந்தத் திரையிலேயே இருக்கும்.",
  splitHeading: (riders) => `${riders} பயணிகளுக்குக் கட்டணம் எப்படிப் பகிரப்படும்`,
  soloFare: "தனியாகக் கட்டணம்",
  sharedFare: "பகிர்ந்த கட்டணம் (முழுப் பயணம்)",
  yourShare: "உங்கள் பங்கு",
  saving: "உங்கள் சேமிப்பு",
  noSaving: "சேமிப்பு இல்லை",
  maybeSaving: "உறுதி இல்லை",
  fromMatcher: "நான்கு எண்களும் நேரடியாக மேட்சரின் மதிப்பீட்டிலிருந்து வருகின்றன.",
  cardShare: (riders, share) => `${riders} பயணிகள் பகிர்வில் உங்கள் பங்கு ${share}`,
  staleSplit: (riders) => `இந்தப் பகிர்வு நீங்கள் தடுத்தவர் உட்பட ${riders} பயணிகளுக்கு மதிப்பிடப்பட்டது. குறைவான பயணிகள் என்றால் ஒவ்வொரு பங்கும் அதிகமாகும்.`,
  unavailableTitle: "துணை இப்போது பெங்களூருவில் மட்டுமே கிடைக்கும்",
  unavailableCity: "இந்த இணைப்பு வேறு நகரத்துக்கானது. கற்பனை டெமோ சுயவிவரங்கள் பெங்களூருவில் மட்டுமே உள்ளன, எனவே தவறான நகரப் பொருத்தங்களைக் காட்ட மாட்டோம். பயணம் பக்கத்தில் இந்தப் பயணத்தின் எல்லா வழிகளையும் ஒப்பிடலாம்.",
  unavailableMalformed: "இந்த இணைப்பில் உள்ள இடங்கள் அல்லது நேரத்தைப் படிக்க முடியவில்லை. துணை பெங்களூரு இடங்களுடன் மட்டுமே இயங்கும்.",
  backToMove: "பயணத்துக்குத் திரும்பு",
  tryDemo: "பெங்களூரு டெமோவை முயற்சிக்கவும்",
  nobodyNote: "யாரும் தொடர்பு கொள்ளப்படவில்லை — இவை கற்பனை டெமோ சுயவிவரங்கள்.",
};

const te: MatchCopy = {
  scopeTitle: "బెంగళూరు మాత్రమే · డెమో డేటా — కల్పితం",
  scopeBody: "తోడు బెంగళూరు ప్రదేశాలకు మాత్రమే పనిచేసే డెమో. కింద ఉన్న ప్రతి ప్రొఫైల్ ఒక కల్పిత వ్యక్తి.",
  noContact: "ఏ నిజమైన వ్యక్తినీ సంప్రదించరు. అభ్యర్థనలు, రిపోర్టులు, బ్లాక్‌లు ఈ స్క్రీన్‌పైనే ఉంటాయి.",
  splitHeading: (riders) => `${riders} మంది ప్రయాణికులకు ఛార్జీ ఎలా పంచుకుంటారు`,
  soloFare: "ఒక్కరి ఛార్జీ",
  sharedFare: "పంచుకున్న ఛార్జీ (మొత్తం ప్రయాణం)",
  yourShare: "మీ వాటా",
  saving: "మీ ఆదా",
  noSaving: "ఆదా లేదు",
  maybeSaving: "ఖచ్చితం కాదు",
  fromMatcher: "నాలుగు సంఖ్యలూ నేరుగా మ్యాచర్ అంచనా నుంచే వస్తాయి.",
  cardShare: (riders, share) => `${riders} మంది పంపకంలో మీ వాటా ${share}`,
  staleSplit: (riders) => `ఈ పంపకం మీరు బ్లాక్ చేసిన వ్యక్తితో సహా ${riders} మంది ప్రయాణికులకు అంచనా వేశారు. తక్కువ మంది ఉంటే ప్రతి వాటా పెరుగుతుంది.`,
  unavailableTitle: "తోడు ప్రస్తుతం బెంగళూరులో మాత్రమే అందుబాటులో ఉంది",
  unavailableCity: "ఈ లింక్ వేరే నగరానిది. కల్పిత డెమో ప్రొఫైల్స్ బెంగళూరులో మాత్రమే ఉన్నాయి, కాబట్టి తప్పు నగరపు మ్యాచ్‌లు చూపించం. ప్రయాణంలో ఈ ట్రిప్‌కు ఉన్న అన్ని మార్గాలను పోల్చవచ్చు.",
  unavailableMalformed: "ఈ లింక్‌లోని ప్రదేశాలు లేదా సమయం చదవలేకపోయాం. తోడు బెంగళూరు ప్రదేశాలతో మాత్రమే పనిచేస్తుంది.",
  backToMove: "ప్రయాణానికి తిరిగి వెళ్ళండి",
  tryDemo: "బెంగళూరు డెమో ప్రయత్నించండి",
  nobodyNote: "ఎవరినీ సంప్రదించలేదు — ఇవి కల్పిత డెమో ప్రొఫైల్స్.",
};

const mr: MatchCopy = {
  scopeTitle: "फक्त बेंगळुरू · डेमो डेटा — काल्पनिक",
  scopeBody: "सोबती हा फक्त बेंगळुरूमधील ठिकाणांसाठी चालणारा डेमो आहे. खालील प्रत्येक प्रोफाइल एक काल्पनिक व्यक्ती आहे.",
  noContact: "कोणत्याही खऱ्या व्यक्तीशी संपर्क केला जात नाही. विनंत्या, तक्रारी आणि ब्लॉक याच स्क्रीनवर राहतात.",
  splitHeading: (riders) => `${riders} प्रवाशांमध्ये भाडे कसे वाटले जाईल`,
  soloFare: "एकट्याचे भाडे",
  sharedFare: "वाटून घेतलेले भाडे (पूर्ण प्रवास)",
  yourShare: "तुमचा वाटा",
  saving: "तुमची बचत",
  noSaving: "बचत नाही",
  maybeSaving: "खात्री नाही",
  fromMatcher: "चारही आकडे थेट मॅचरच्या अंदाजातून येतात.",
  cardShare: (riders, share) => `${riders} प्रवाशांच्या वाटणीत तुमचा वाटा ${share}`,
  staleSplit: (riders) => `ही वाटणी तुम्ही ब्लॉक केलेल्या व्यक्तीसह ${riders} प्रवाशांसाठी अंदाजली होती. कमी प्रवासी असल्यास प्रत्येक वाटा वाढेल.`,
  unavailableTitle: "सोबती सध्या फक्त बेंगळुरूमध्ये उपलब्ध आहे",
  unavailableCity: "ही लिंक दुसऱ्या शहराची आहे. काल्पनिक डेमो प्रोफाइल फक्त बेंगळुरूमध्ये आहेत, म्हणून आम्ही चुकीच्या शहराचे मॅच दाखवणार नाही. प्रवासमध्ये तुम्ही या प्रवासाचे सर्व पर्याय तुलना करू शकता.",
  unavailableMalformed: "या लिंकमधील ठिकाणे किंवा वेळ वाचता आली नाही. सोबती फक्त बेंगळुरूमधील ठिकाणांसोबत चालतो.",
  backToMove: "प्रवासकडे परत जा",
  tryDemo: "बेंगळुरू डेमो वापरून पहा",
  nobodyNote: "कोणाशीही संपर्क केला नाही — हे काल्पनिक डेमो प्रोफाइल आहेत.",
};

export const MATCH_COPY: Record<Locale, MatchCopy> = { en, hi, kn, ta, te, mr };
