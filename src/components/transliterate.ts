"use client";

import type { PromptLanguageCode } from "./promptLanguages";

const SUPPORTED = new Set<PromptLanguageCode>(["hi", "kn", "ta", "te", "bn", "mr"]);

/**
 * In-memory cache so repeated words convert instantly with zero extra requests.
 */
const cache = new Map<string, string>();

/**
 * Offline dictionary for common travel & everyday words (0ms instant conversion).
 */
const OFFLINE_WORDS: Partial<Record<PromptLanguageCode, Record<string, string>>> = {
  hi: {
    airport: "एयरपोर्ट",
    metro: "मेट्रो",
    bus: "बस",
    auto: "ऑटो",
    cab: "कैब",
    taxi: "टैक्सी",
    train: "ट्रेन",
    budget: "बजट",
    safe: "सुरक्षित",
    raat: "रात",
    rat: "रात",
    din: "दिन",
    baje: "बजे",
    sham: "शाम",
    subah: "सुबह",
    se: "से",
    ko: "को",
    ke: "के",
    ka: "का",
    ki: "की",
    me: "में",
    mein: "में",
    pe: "पे",
    par: "पर",
    hai: "है",
    hain: "हैं",
    ho: "हो",
    tha: "था",
    the: "थे",
    chahiye: "चाहिए",
    sasta: "सस्ता",
    sasti: "सस्ती",
    trip: "ट्रिप",
    plan: "प्लान",
    hostel: "हॉस्टल",
    hotel: "होटल",
    station: "स्टेशन",
    road: "रोड",
    bangalore: "बेंगलुरु",
    bengaluru: "बेंगलुरु",
    indiranagar: "इंदिरानगर",
    koramangala: "कोरमंगला",
    delhi: "दिल्ली",
    mumbai: "मुंबई",
    pune: "पुणे",
    jaipur: "जयपुर",
    kahaan: "कहाँ",
    kahan: "कहाँ",
    kab: "कब",
    kitna: "कितना",
    kitne: "कितने",
    jaana: "जाना",
    jana: "जाना",
    jao: "जाओ",
    ghoomna: "घूमना",
    ghumne: "घूमने",
    mujhe: "मुझे",
    muje: "मुझे",
    mera: "मेरा",
    meri: "मेरी",
    hum: "हम",
    aap: "आप",
    kya: "क्या",
    kaise: "कैसे",
    aur: "और",
    ya: "या",
    nahi: "नहीं",
    haan: "हाँ",
    aaj: "आज",
    kal: "कल",
    abhi: "अभी",
    yaha: "यहाँ",
    yahan: "यहाँ",
    waha: "वहाँ",
    wahan: "वहाँ",
    ghar: "घर",
    paise: "पैसे",
    rupaye: "रुपये",
    safar: "सफ़र",
    yatra: "यात्रा",
    batao: "बताओ",
    karna: "करना",
    karo: "करो",
    accha: "अच्छा",
    theek: "ठीक",
    bahut: "बहुत",
    kam: "कम",
    zyada: "ज़्यादा",
    jaldi: "जल्दी",
    samay: "समय",
    time: "टाइम",
    best: "बेस्ट",
    fast: "फ़ास्ट",
    cheap: "सस्ता",
    option: "ऑप्शन",
    hello: "हैलो",
    hi: "हाय",
    namaste: "नमस्ते",
    to: "टू",
    from: "से",
    in: "में",
    at: "पर",
    day: "दिन",
    days: "दिन",
    night: "रात",
    need: "चाहिए",
    want: "चाहता",
    travel: "ट्रैवल",
    go: "जाना",
  },
  mr: {
    airport: "एअरपोर्ट",
    metro: "मेट्रो",
    bus: "बस",
    auto: "रिक्षा",
    cab: "कॅब",
    budget: "बजेट",
    safe: "सुरक्षित",
    raat: "रात्री",
    trip: "सहल",
    plan: "प्लॅन",
    bangalore: "बेंगळुरू",
    bengaluru: "बेंगळुरू",
    indiranagar: "इंदिरानगर",
    koramangala: "कोरमंगला",
    namaskar: "नमस्कार",
    mala: "मला",
    kute: "कुठे",
    kuthe: "कुठे",
  },
  kn: {
    airport: "ಏರ್‌ಪೋರ್ಟ್",
    metro: "ಮೆಟ್ರೋ",
    bus: "ಬಸ್",
    auto: "ಆಟೋ",
    cab: "ಕ್ಯಾಬ್",
    budget: "ಬಜೆಟ್",
    safe: "ಸುರಕ್ಷಿತ",
    bengaluru: "ಬೆಂಗಳೂರು",
    bangalore: "ಬೆಂಗಳೂರು",
    indiranagar: "ಇಂದಿರಾನಗರ",
    koramangala: "ಕೋರಮಂಗಲ",
    namaskara: "ನಮಸ್ಕಾರ",
  },
  ta: {
    airport: "விமான நிலையம்",
    metro: "மெட்ரோ",
    bus: "பேருந்து",
    auto: "ஆட்டோ",
    cab: "கேப்",
    budget: "பட்ஜெட்",
    safe: "பாதுகாப்பான",
    bengaluru: "பெங்களூரு",
    bangalore: "பெங்களூரு",
    indiranagar: "இந்திராநகர்",
    koramangala: "கோரமங்களா",
    vanakkam: "வணக்கம்",
  },
  te: {
    airport: "ఎయిర్‌పోర్ట్",
    metro: "మెట్రో",
    bus: "బస్సు",
    auto: "ఆటో",
    cab: "క్యాబ్",
    budget: "బడ్జెట్",
    safe: "సురక్షితమైన",
    bengaluru: "బెంగళూరు",
    bangalore: "బెంగళూరు",
    indiranagar: "ఇందిరానగర్",
    koramangala: "కోరమంగళ",
    namaskaram: "నమస్కారం",
  },
  bn: {
    airport: "এয়ারপোর্ট",
    metro: "মেট্রো",
    bus: "বাস",
    auto: "অটো",
    cab: "ক্যাব",
    budget: "বাজেট",
    safe: "নিরাপদ",
    bengaluru: "বেঙ্গালুরু",
    bangalore: "বেঙ্গালুরু",
    indiranagar: "ইন্দিরানগর",
    koramangala: "কোরামঙ্গলা",
    nomoshkar: "নমস্কার",
  },
};

export function supportsTransliteration(code: PromptLanguageCode): boolean {
  return SUPPORTED.has(code);
}

/**
 * Synchronous lookup from in-memory cache + offline dictionary (0ms delay).
 */
export function lookupOfflineWord(word: string, lang: PromptLanguageCode): string | null {
  const clean = word.trim();
  if (!clean || !/^[a-zA-Z]+$/.test(clean) || !SUPPORTED.has(lang)) return null;

  const lower = clean.toLowerCase();
  const key = `${lang}:${lower}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const offline = OFFLINE_WORDS[lang]?.[lower];
  if (offline) {
    cache.set(key, offline);
    return offline;
  }
  return null;
}

/**
 * Transliterate a single English word via our CORS-free server proxy `/api/transliterate`,
 * falling back to the offline dictionary.
 */
export async function transliterateWord(
  word: string,
  lang: PromptLanguageCode,
): Promise<string> {
  const clean = word.trim();
  if (!clean || !/^[a-zA-Z]+$/.test(clean) || !SUPPORTED.has(lang)) return word;

  const instant = lookupOfflineWord(clean, lang);
  if (instant) return instant;

  const key = `${lang}:${clean.toLowerCase()}`;
  try {
    const res = await fetch(
      `/api/transliterate?text=${encodeURIComponent(clean)}&lang=${encodeURIComponent(lang)}`,
    );
    if (res.ok) {
      const data = await res.json();
      if (typeof data?.result === "string" && data.result && data.result !== clean) {
        cache.set(key, data.result);
        return data.result;
      }
    }
  } catch {
    // Graceful fallback below
  }

  return word;
}

/**
 * Convert every English word in a sentence into the target Indic script.
 */
export async function transliterateTextWords(
  text: string,
  lang: PromptLanguageCode,
): Promise<string> {
  if (!supportsTransliteration(lang)) return text;

  const tokens = text.split(/(\s+)/);
  const converted = await Promise.all(
    tokens.map(async (tok) => {
      if (/^[a-zA-Z]+$/.test(tok)) {
        return transliterateWord(tok, lang);
      }
      return tok;
    }),
  );
  return converted.join("");
}
