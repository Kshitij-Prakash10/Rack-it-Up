/**
 * Devanagari → Latin letters, so a place written in Hindi or Marathi
 * ("एयरपोर्ट से इंदिरानगर") matches the English names and aliases in the seed.
 * Pure: no I/O. Common English loanwords are mapped to their spelling first;
 * everything else is transliterated letter by letter with the word-final
 * inherent vowel dropped ("इंदिरानगर" → "indiranagar", "कोरमंगला" → "koramangala").
 * The landmark matcher's near-spelling step absorbs small differences.
 */

const WORDS: Record<string, string> = {
  "एयरपोर्ट": "airport",
  "एअरपोर्ट": "airport",
  "एरपोर्ट": "airport",
  "हवाईअड्डा": "airport",
  "हवाईअड्डे": "airport",
  "विमानतळ": "airport",
  "स्टेशन": "station",
  "रेलवे": "railway",
  "मेट्रो": "metro",
  "हॉस्टल": "hostel",
  "होस्टल": "hostel",
  "होटल": "hotel",
  "मॉल": "mall",
  "रोड": "road",
  "पार्क": "park",
  "बीच": "beach",
  "गेट": "gate",
  "फोर्ट": "fort",
  "पैलेस": "palace",
  "मार्केट": "market",
  "बस": "bus",
  "स्टैंड": "stand",
  // Words the offline parser keys on, in its Hinglish spelling.
  "बजट": "budget",
  "रात": "raat",
  "रात्री": "raat",
  "रात्रि": "raat",
  "शाम": "shaam",
  "सुबह": "subah",
  "हज़ार": "hazaar",
  "हजार": "hazaar",
  "सस्ता": "sasta",
  "सबसे": "sabse",
  "दिल्ली": "delhi",
  "मुम्बई": "mumbai",
  "बम्बई": "mumbai",
  "बैंगलोर": "bangalore",
  "बंगलौर": "bangalore",
  "बेंगलुरु": "bengaluru",
  "बेंगलूरु": "bengaluru",
  "बेंगळुरू": "bengaluru",
  "कोलकाता": "kolkata",
  "चेन्नई": "chennai",
  "हैदराबाद": "hyderabad",
  "गोवा": "goa",
  "मैसूर": "mysore",
  "वाराणसी": "varanasi",
  "बनारस": "varanasi",
  "काशी": "varanasi",
};

const CONSONANTS: Record<string, string> = {
  क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "n",
  च: "ch", छ: "chh", ज: "j", झ: "jh", ञ: "n",
  ट: "t", ठ: "th", ड: "d", ढ: "dh", ण: "n",
  त: "t", थ: "th", द: "d", ध: "dh", न: "n",
  प: "p", फ: "ph", ब: "b", भ: "bh", म: "m",
  य: "y", र: "r", ल: "l", ळ: "l", व: "v",
  श: "sh", ष: "sh", स: "s", ह: "h",
  क़: "q", ख़: "kh", ग़: "g", ज़: "z", ड़: "d", ढ़: "rh", फ़: "f",
};

const VOWELS: Record<string, string> = {
  अ: "a", आ: "a", इ: "i", ई: "i", उ: "u", ऊ: "u", ऋ: "ri",
  ए: "e", ऐ: "ai", ओ: "o", औ: "au", ऑ: "o", ऍ: "e",
};

const SIGNS: Record<string, string> = {
  "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri",
  "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o", "ॅ": "e",
};

const VIRAMA = "्";
const NUKTA = "़";
const DEVANAGARI = /[ऀ-ॿ]/;

function word(w: string): string {
  const known = WORDS[w];
  if (known) return known;
  const chars = [...w.normalize("NFC")];
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    let ch = chars[i];
    if (chars[i + 1] === NUKTA) ch += chars[++i];
    const next = chars[i + 1];
    const cons = CONSONANTS[ch.normalize("NFC")] ?? CONSONANTS[ch];
    if (cons !== undefined) {
      out += cons;
      if (next === VIRAMA) i++;
      else if (next !== undefined && next in SIGNS) out += SIGNS[chars[++i]];
      else if (i < chars.length - 1) out += "a"; // inherent vowel, dropped at the end of a word
      continue;
    }
    if (ch in VOWELS) out += VOWELS[ch];
    else if (ch === "ं" || ch === "ँ") out += /^[पफबभम]/.test(next ?? "") ? "m" : "n";
    else if (ch === "ः") out += "h";
    else if (ch >= "०" && ch <= "९") out += String(ch.charCodeAt(0) - 0x0966);
    else if (!DEVANAGARI.test(ch)) out += ch;
  }
  return out;
}

/** The text with every Devanagari word in Latin letters; other text is unchanged. */
export function devanagariToLatin(text: string): string {
  if (!DEVANAGARI.test(text)) return text;
  return text
    .replace(/हवाई\s+अड्ड[ाे]/g, "airport")
    .replace(/[ऀ-ॿ]+/g, (w) => word(w));
}
