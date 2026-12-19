import type { Locale } from "@/i18n/config";

/** Copy for the "How we calculated this" panel. Money is pre-formatted by the caller. */
export interface CalcCopy {
  open: string;
  loading: string;
  failed: string;
  retry: string;
  mismatch: string;
  fare: string;
  time: string;
  co2: string;
  rank: string;
  free: string;
  total: string;
  meter: (base: string, baseKm: string, perKm: string, km: string) => string;
  night: (mult: string, from: string, to: string) => string;
  times: (n: number, unit: "people" | "autos" | "cabs") => string;
  slab: (maxKm: string | null, fare: string) => string;
  busFare: (base: string, baseKm: string, perKm: string, cap: string) => string;
  airportBus: (perKm: string, min: string, max: string) => string;
  cabLow: (base: string, perKm: string, perMin: string, min: string, km: string) => string;
  cabHigh: (surge: string, cap: string) => string;
  airportFee: (fee: string) => string;
  wait: (min: number) => string;
  ride: (min: number, kmh: string | null) => string;
  walking: (min: number, kmh: string) => string;
  traffic: (mult: string, at: string) => string;
  co2Line: (km: string, g: number, units: number, unit: "people" | "vehicles") => string;
  parts: { cost: string; time: string; co2: string; walk: string; traffic: string; safety: string; rain: string };
  rankNote: (pref: string) => string;
  nightBoost: string;
  score: (score: string) => string;
  badge: string;
  footer: string;
}

const en: CalcCopy = {
  open: "How we calculated this",
  loading: "Working out the breakdown…",
  failed: "Couldn't load the breakdown.",
  retry: "Try again",
  mismatch: "The inputs changed since this comparison. Compare again to see its breakdown.",
  fare: "Fare",
  time: "Time",
  co2: "CO₂",
  rank: "Why this rank",
  free: "free",
  total: "Total",
  meter: (base, baseKm, perKm, km) => `Meter: ${base} for the first ${baseKm} km + ${km} km × ${perKm}/km`,
  night: (mult, from, to) => `× ${mult} night fare (${from}–${to})`,
  times: (n, unit) => `× ${n} ${unit === "people" ? "people" : unit === "autos" ? "autos" : "cabs"}`,
  slab: (maxKm, fare) => (maxKm ? `Fare slab up to ${maxKm} km: ${fare}` : `Top fare slab: ${fare}`),
  busFare: (base, baseKm, perKm, cap) => `${base} for the first ${baseKm} km + ${perKm}/km, capped at ${cap}`,
  airportBus: (perKm, min, max) => `${perKm}/km, rounded to ₹10, kept within ${min}–${max}`,
  cabLow: (base, perKm, perMin, min, km) => `Low: ${base} + ${km} km × ${perKm} + ${min} min × ${perMin}`,
  cabHigh: (surge, cap) => `High: higher app rates × ${surge} surge (capped at ${cap}×)`,
  airportFee: (fee) => `+ ${fee} airport toll and pickup (est.)`,
  wait: (min) => `${min} min wait`,
  ride: (min, kmh) => (kmh ? `${min} min ride at ~${kmh} km/h` : `${min} min ride`),
  walking: (min, kmh) => `${min} min on foot at ${kmh} km/h`,
  traffic: (mult, at) => `Road legs use est. traffic ×${mult} at ${at}.`,
  co2Line: (km, g, units, unit) => `${km} km × ${g} g/km × ${units} ${unit === "people" ? (units === 1 ? "person" : "people") : units === 1 ? "vehicle" : "vehicles"}`,
  parts: { cost: "Cost", time: "Time", co2: "CO₂", walk: "Walking", traffic: "Traffic", safety: "Night safety", rain: "Rain" },
  rankNote: (pref) => `Each bar is weighted for "${pref}". Lower total = better rank.`,
  nightBoost: "After dark, night safety counts double.",
  score: (score) => `Score ${score}`,
  badge: "Maths by code · words by AI",
  footer: "Every rupee, minute and gram here is computed by code from published tariffs and our data. The AI only writes the sentence above.",
};

const hi: CalcCopy = {
  open: "हमने यह कैसे निकाला",
  loading: "हिसाब तैयार हो रहा है…",
  failed: "हिसाब लोड नहीं हो सका।",
  retry: "फिर कोशिश करें",
  mismatch: "इस तुलना के बाद इनपुट बदल गए हैं। हिसाब देखने के लिए फिर से तुलना करें।",
  fare: "किराया",
  time: "समय",
  co2: "CO₂",
  rank: "यह रैंक क्यों",
  free: "मुफ़्त",
  total: "कुल",
  meter: (base, baseKm, perKm, km) => `मीटर: पहले ${baseKm} किमी के ${base} + ${km} किमी × ${perKm}/किमी`,
  night: (mult, from, to) => `× ${mult} रात का किराया (${from}–${to})`,
  times: (n, unit) => `× ${n} ${unit === "people" ? "लोग" : unit === "autos" ? "ऑटो" : "कैब"}`,
  slab: (maxKm, fare) => (maxKm ? `${maxKm} किमी तक का स्लैब: ${fare}` : `सबसे ऊँचा स्लैब: ${fare}`),
  busFare: (base, baseKm, perKm, cap) => `पहले ${baseKm} किमी के ${base} + ${perKm}/किमी, अधिकतम ${cap}`,
  airportBus: (perKm, min, max) => `${perKm}/किमी, ₹10 तक पूर्णांकित, ${min}–${max} के भीतर`,
  cabLow: (base, perKm, perMin, min, km) => `न्यूनतम: ${base} + ${km} किमी × ${perKm} + ${min} मिनट × ${perMin}`,
  cabHigh: (surge, cap) => `अधिकतम: ऊँची ऐप दरें × ${surge} सर्ज (सीमा ${cap}×)`,
  airportFee: (fee) => `+ ${fee} एयरपोर्ट टोल और पिकअप (अनुमान)`,
  wait: (min) => `${min} मिनट इंतज़ार`,
  ride: (min, kmh) => (kmh ? `${min} मिनट सफ़र, ~${kmh} किमी/घं` : `${min} मिनट सफ़र`),
  walking: (min, kmh) => `${min} मिनट पैदल, ${kmh} किमी/घं`,
  traffic: (mult, at) => `सड़क वाले हिस्सों में ${at} पर अनुमानित ट्रैफ़िक ×${mult}।`,
  co2Line: (km, g, units, unit) => `${km} किमी × ${g} ग्रा/किमी × ${units} ${unit === "people" ? "लोग" : "वाहन"}`,
  parts: { cost: "खर्च", time: "समय", co2: "CO₂", walk: "पैदल", traffic: "ट्रैफ़िक", safety: "रात की सुरक्षा", rain: "बारिश" },
  rankNote: (pref) => `हर पट्टी "${pref}" के हिसाब से तौली गई है। कुल जितना कम, रैंक उतनी बेहतर।`,
  nightBoost: "अँधेरे के बाद रात की सुरक्षा का वज़न दोगुना होता है।",
  score: (score) => `स्कोर ${score}`,
  badge: "हिसाब कोड से · शब्द AI से",
  footer: "यहाँ हर रुपया, मिनट और ग्राम कोड ने प्रकाशित दरों और हमारे डेटा से निकाला है। AI सिर्फ़ ऊपर वाला वाक्य लिखता है।",
};

const kn: CalcCopy = {
  open: "ನಾವು ಇದನ್ನು ಹೇಗೆ ಲೆಕ್ಕ ಹಾಕಿದೆವು",
  loading: "ಲೆಕ್ಕ ಸಿದ್ಧವಾಗುತ್ತಿದೆ…",
  failed: "ಲೆಕ್ಕವನ್ನು ತೆರೆಯಲಾಗಲಿಲ್ಲ.",
  retry: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
  mismatch: "ಈ ಹೋಲಿಕೆಯ ನಂತರ ಮಾಹಿತಿ ಬದಲಾಗಿದೆ. ಲೆಕ್ಕ ನೋಡಲು ಮತ್ತೆ ಹೋಲಿಸಿ.",
  fare: "ದರ",
  time: "ಸಮಯ",
  co2: "CO₂",
  rank: "ಈ ಸ್ಥಾನ ಏಕೆ",
  free: "ಉಚಿತ",
  total: "ಒಟ್ಟು",
  meter: (base, baseKm, perKm, km) => `ಮೀಟರ್: ಮೊದಲ ${baseKm} ಕಿಮೀಗೆ ${base} + ${km} ಕಿಮೀ × ${perKm}/ಕಿಮೀ`,
  night: (mult, from, to) => `× ${mult} ರಾತ್ರಿ ದರ (${from}–${to})`,
  times: (n, unit) => `× ${n} ${unit === "people" ? "ಜನ" : unit === "autos" ? "ಆಟೋ" : "ಕ್ಯಾಬ್"}`,
  slab: (maxKm, fare) => (maxKm ? `${maxKm} ಕಿಮೀವರೆಗಿನ ದರ ಹಂತ: ${fare}` : `ಅತಿ ಮೇಲಿನ ದರ ಹಂತ: ${fare}`),
  busFare: (base, baseKm, perKm, cap) => `ಮೊದಲ ${baseKm} ಕಿಮೀಗೆ ${base} + ${perKm}/ಕಿಮೀ, ಗರಿಷ್ಠ ${cap}`,
  airportBus: (perKm, min, max) => `${perKm}/ಕಿಮೀ, ₹10ಕ್ಕೆ ಪೂರ್ಣಗೊಳಿಸಿ, ${min}–${max} ಒಳಗೆ`,
  cabLow: (base, perKm, perMin, min, km) => `ಕಡಿಮೆ: ${base} + ${km} ಕಿಮೀ × ${perKm} + ${min} ನಿಮಿಷ × ${perMin}`,
  cabHigh: (surge, cap) => `ಹೆಚ್ಚು: ಹೆಚ್ಚಿನ ಆ್ಯಪ್ ದರ × ${surge} ಸರ್ಜ್ (ಮಿತಿ ${cap}×)`,
  airportFee: (fee) => `+ ${fee} ವಿಮಾನ ನಿಲ್ದಾಣ ಟೋಲ್ ಮತ್ತು ಪಿಕಪ್ (ಅಂದಾಜು)`,
  wait: (min) => `${min} ನಿಮಿಷ ಕಾಯುವಿಕೆ`,
  ride: (min, kmh) => (kmh ? `${min} ನಿಮಿಷ ಪ್ರಯಾಣ, ~${kmh} ಕಿಮೀ/ಗಂ` : `${min} ನಿಮಿಷ ಪ್ರಯಾಣ`),
  walking: (min, kmh) => `${min} ನಿಮಿಷ ನಡಿಗೆ, ${kmh} ಕಿಮೀ/ಗಂ`,
  traffic: (mult, at) => `ರಸ್ತೆ ಭಾಗಗಳಿಗೆ ${at}ಕ್ಕೆ ಅಂದಾಜು ಟ್ರಾಫಿಕ್ ×${mult}.`,
  co2Line: (km, g, units, unit) => `${km} ಕಿಮೀ × ${g} ಗ್ರಾಂ/ಕಿಮೀ × ${units} ${unit === "people" ? "ಜನ" : "ವಾಹನ"}`,
  parts: { cost: "ಖರ್ಚು", time: "ಸಮಯ", co2: "CO₂", walk: "ನಡಿಗೆ", traffic: "ಟ್ರಾಫಿಕ್", safety: "ರಾತ್ರಿ ಸುರಕ್ಷತೆ", rain: "ಮಳೆ" },
  rankNote: (pref) => `ಪ್ರತಿ ಪಟ್ಟಿಯನ್ನು "${pref}" ಆಯ್ಕೆಗೆ ತೂಗಲಾಗಿದೆ. ಒಟ್ಟು ಕಡಿಮೆ ಇದ್ದಷ್ಟು ಸ್ಥಾನ ಉತ್ತಮ.`,
  nightBoost: "ಕತ್ತಲಾದ ನಂತರ ರಾತ್ರಿ ಸುರಕ್ಷತೆಗೆ ಎರಡು ಪಟ್ಟು ತೂಕ.",
  score: (score) => `ಅಂಕ ${score}`,
  badge: "ಲೆಕ್ಕ ಕೋಡ್‌ನಿಂದ · ಪದಗಳು AI ಯಿಂದ",
  footer: "ಇಲ್ಲಿನ ಪ್ರತಿ ರೂಪಾಯಿ, ನಿಮಿಷ ಮತ್ತು ಗ್ರಾಂ ಅನ್ನು ಪ್ರಕಟಿತ ದರಗಳು ಮತ್ತು ನಮ್ಮ ಡೇಟಾದಿಂದ ಕೋಡ್ ಲೆಕ್ಕ ಹಾಕುತ್ತದೆ. AI ಮೇಲಿನ ವಾಕ್ಯವನ್ನು ಮಾತ್ರ ಬರೆಯುತ್ತದೆ.",
};

const ta: CalcCopy = {
  open: "இதை எப்படிக் கணக்கிட்டோம்",
  loading: "கணக்கு தயாராகிறது…",
  failed: "கணக்கை ஏற்ற முடியவில்லை.",
  retry: "மீண்டும் முயலவும்",
  mismatch: "இந்த ஒப்பீட்டுக்குப் பின் உள்ளீடுகள் மாறிவிட்டன. கணக்கைப் பார்க்க மீண்டும் ஒப்பிடுங்கள்.",
  fare: "கட்டணம்",
  time: "நேரம்",
  co2: "CO₂",
  rank: "ஏன் இந்த இடம்",
  free: "இலவசம்",
  total: "மொத்தம்",
  meter: (base, baseKm, perKm, km) => `மீட்டர்: முதல் ${baseKm} கிமீக்கு ${base} + ${km} கிமீ × ${perKm}/கிமீ`,
  night: (mult, from, to) => `× ${mult} இரவுக் கட்டணம் (${from}–${to})`,
  times: (n, unit) => `× ${n} ${unit === "people" ? "பேர்" : unit === "autos" ? "ஆட்டோ" : "கேப்"}`,
  slab: (maxKm, fare) => (maxKm ? `${maxKm} கிமீ வரையிலான கட்டணப் படி: ${fare}` : `உயர் கட்டணப் படி: ${fare}`),
  busFare: (base, baseKm, perKm, cap) => `முதல் ${baseKm} கிமீக்கு ${base} + ${perKm}/கிமீ, அதிகபட்சம் ${cap}`,
  airportBus: (perKm, min, max) => `${perKm}/கிமீ, ₹10க்கு முழுமையாக்கி, ${min}–${max} வரம்பில்`,
  cabLow: (base, perKm, perMin, min, km) => `குறைந்தது: ${base} + ${km} கிமீ × ${perKm} + ${min} நிமி × ${perMin}`,
  cabHigh: (surge, cap) => `அதிகம்: உயர் ஆப் விகிதம் × ${surge} சர்ஜ் (வரம்பு ${cap}×)`,
  airportFee: (fee) => `+ ${fee} விமான நிலைய சுங்கம் மற்றும் பிக்அப் (மதிப்பீடு)`,
  wait: (min) => `${min} நிமி காத்திருப்பு`,
  ride: (min, kmh) => (kmh ? `${min} நிமி பயணம், ~${kmh} கிமீ/ம` : `${min} நிமி பயணம்`),
  walking: (min, kmh) => `${min} நிமி நடை, ${kmh} கிமீ/ம`,
  traffic: (mult, at) => `சாலைப் பகுதிகளுக்கு ${at} மணிக்கு மதிப்பிட்ட போக்குவரத்து ×${mult}.`,
  co2Line: (km, g, units, unit) => `${km} கிமீ × ${g} கி/கிமீ × ${units} ${unit === "people" ? "பேர்" : "வாகனம்"}`,
  parts: { cost: "செலவு", time: "நேரம்", co2: "CO₂", walk: "நடை", traffic: "போக்குவரத்து", safety: "இரவுப் பாதுகாப்பு", rain: "மழை" },
  rankNote: (pref) => `ஒவ்வொரு பட்டையும் "${pref}" விருப்பத்துக்கு எடையிடப்பட்டது. மொத்தம் குறைவாக இருந்தால் இடம் சிறந்தது.`,
  nightBoost: "இருட்டிய பின் இரவுப் பாதுகாப்புக்கு இரட்டை எடை.",
  score: (score) => `மதிப்பெண் ${score}`,
  badge: "கணக்கு குறியீட்டால் · சொற்கள் AI ஆல்",
  footer: "இங்குள்ள ஒவ்வொரு ரூபாயும் நிமிடமும் கிராமும் வெளியிடப்பட்ட கட்டணங்கள் மற்றும் எங்கள் தரவிலிருந்து குறியீட்டால் கணக்கிடப்படுகின்றன. AI மேலே உள்ள வாக்கியத்தை மட்டுமே எழுதுகிறது.",
};

const te: CalcCopy = {
  open: "మేము దీన్ని ఎలా లెక్కించామంటే",
  loading: "లెక్క సిద్ధమవుతోంది…",
  failed: "లెక్కను లోడ్ చేయలేకపోయాం.",
  retry: "మళ్లీ ప్రయత్నించండి",
  mismatch: "ఈ పోలిక తర్వాత వివరాలు మారాయి. లెక్క చూడటానికి మళ్లీ పోల్చండి.",
  fare: "ఛార్జీ",
  time: "సమయం",
  co2: "CO₂",
  rank: "ఈ స్థానం ఎందుకు",
  free: "ఉచితం",
  total: "మొత్తం",
  meter: (base, baseKm, perKm, km) => `మీటర్: మొదటి ${baseKm} కి.మీ.కు ${base} + ${km} కి.మీ. × ${perKm}/కి.మీ.`,
  night: (mult, from, to) => `× ${mult} రాత్రి ఛార్జీ (${from}–${to})`,
  times: (n, unit) => `× ${n} ${unit === "people" ? "మంది" : unit === "autos" ? "ఆటోలు" : "క్యాబ్‌లు"}`,
  slab: (maxKm, fare) => (maxKm ? `${maxKm} కి.మీ. వరకు ఛార్జీ శ్రేణి: ${fare}` : `అత్యధిక ఛార్జీ శ్రేణి: ${fare}`),
  busFare: (base, baseKm, perKm, cap) => `మొదటి ${baseKm} కి.మీ.కు ${base} + ${perKm}/కి.మీ., గరిష్ఠం ${cap}`,
  airportBus: (perKm, min, max) => `${perKm}/కి.మీ., ₹10కి సరిచేసి, ${min}–${max} లోపల`,
  cabLow: (base, perKm, perMin, min, km) => `కనిష్ఠం: ${base} + ${km} కి.మీ. × ${perKm} + ${min} నిమి × ${perMin}`,
  cabHigh: (surge, cap) => `గరిష్ఠం: ఎక్కువ యాప్ రేట్లు × ${surge} సర్జ్ (పరిమితి ${cap}×)`,
  airportFee: (fee) => `+ ${fee} విమానాశ్రయ టోల్, పికప్ (అంచనా)`,
  wait: (min) => `${min} నిమి నిరీక్షణ`,
  ride: (min, kmh) => (kmh ? `${min} నిమి ప్రయాణం, ~${kmh} కి.మీ./గం` : `${min} నిమి ప్రయాణం`),
  walking: (min, kmh) => `${min} నిమి నడక, ${kmh} కి.మీ./గం`,
  traffic: (mult, at) => `రోడ్డు భాగాలకు ${at}కి అంచనా ట్రాఫిక్ ×${mult}.`,
  co2Line: (km, g, units, unit) => `${km} కి.మీ. × ${g} గ్రా/కి.మీ. × ${units} ${unit === "people" ? "మంది" : "వాహనాలు"}`,
  parts: { cost: "ఖర్చు", time: "సమయం", co2: "CO₂", walk: "నడక", traffic: "ట్రాఫిక్", safety: "రాత్రి భద్రత", rain: "వర్షం" },
  rankNote: (pref) => `ప్రతి పట్టీని "${pref}" ఎంపికకు తూచాం. మొత్తం తక్కువైతే స్థానం మెరుగు.`,
  nightBoost: "చీకటి పడ్డాక రాత్రి భద్రతకు రెట్టింపు బరువు.",
  score: (score) => `స్కోరు ${score}`,
  badge: "లెక్క కోడ్‌తో · మాటలు AIతో",
  footer: "ఇక్కడి ప్రతి రూపాయి, నిమిషం, గ్రాము ప్రచురించిన ఛార్జీలు, మా డేటా నుంచి కోడ్ లెక్కిస్తుంది. పై వాక్యాన్ని మాత్రమే AI రాస్తుంది.",
};

const mr: CalcCopy = {
  open: "आम्ही हे कसे काढले",
  loading: "हिशोब तयार होत आहे…",
  failed: "हिशोब लोड होऊ शकला नाही.",
  retry: "पुन्हा प्रयत्न करा",
  mismatch: "या तुलनेनंतर माहिती बदलली आहे. हिशोब पाहण्यासाठी पुन्हा तुलना करा.",
  fare: "भाडे",
  time: "वेळ",
  co2: "CO₂",
  rank: "हा क्रमांक का",
  free: "मोफत",
  total: "एकूण",
  meter: (base, baseKm, perKm, km) => `मीटर: पहिल्या ${baseKm} किमीसाठी ${base} + ${km} किमी × ${perKm}/किमी`,
  night: (mult, from, to) => `× ${mult} रात्रीचे भाडे (${from}–${to})`,
  times: (n, unit) => `× ${n} ${unit === "people" ? "जण" : unit === "autos" ? "रिक्षा" : "कॅब"}`,
  slab: (maxKm, fare) => (maxKm ? `${maxKm} किमीपर्यंतचा भाडे टप्पा: ${fare}` : `सर्वोच्च भाडे टप्पा: ${fare}`),
  busFare: (base, baseKm, perKm, cap) => `पहिल्या ${baseKm} किमीसाठी ${base} + ${perKm}/किमी, कमाल ${cap}`,
  airportBus: (perKm, min, max) => `${perKm}/किमी, ₹10 पर्यंत पूर्णांक, ${min}–${max} मध्ये`,
  cabLow: (base, perKm, perMin, min, km) => `किमान: ${base} + ${km} किमी × ${perKm} + ${min} मिनिटे × ${perMin}`,
  cabHigh: (surge, cap) => `कमाल: जास्त ॲप दर × ${surge} सर्ज (मर्यादा ${cap}×)`,
  airportFee: (fee) => `+ ${fee} विमानतळ टोल आणि पिकअप (अंदाज)`,
  wait: (min) => `${min} मिनिटे थांबणे`,
  ride: (min, kmh) => (kmh ? `${min} मिनिटे प्रवास, ~${kmh} किमी/तास` : `${min} मिनिटे प्रवास`),
  walking: (min, kmh) => `${min} मिनिटे चालत, ${kmh} किमी/तास`,
  traffic: (mult, at) => `रस्त्यावरील भागांसाठी ${at} वाजता अंदाजे वाहतूक ×${mult}.`,
  co2Line: (km, g, units, unit) => `${km} किमी × ${g} ग्रॅ/किमी × ${units} ${unit === "people" ? "जण" : "वाहने"}`,
  parts: { cost: "खर्च", time: "वेळ", co2: "CO₂", walk: "चालणे", traffic: "वाहतूक", safety: "रात्रीची सुरक्षा", rain: "पाऊस" },
  rankNote: (pref) => `प्रत्येक पट्टी "${pref}" पसंतीनुसार तोलली आहे. एकूण जितके कमी, क्रमांक तितका चांगला.`,
  nightBoost: "अंधार पडल्यावर रात्रीच्या सुरक्षेला दुप्पट वजन.",
  score: (score) => `गुण ${score}`,
  badge: "हिशोब कोडने · शब्द AI ने",
  footer: "येथील प्रत्येक रुपया, मिनिट आणि ग्रॅम प्रकाशित दर आणि आमच्या डेटावरून कोड मोजतो. AI फक्त वरचे वाक्य लिहितो.",
};

export const CALC_COPY: Record<Locale, CalcCopy> = { en, hi, kn, ta, te, mr };
