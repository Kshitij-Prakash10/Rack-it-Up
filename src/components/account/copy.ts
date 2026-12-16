import type { Locale } from "@/i18n/config";

/** Why a sign-in or sign-up didn't go through. The server action returns the code; the form shows the text. */
export type AccountError = "disabled" | "rateLimited" | "invalid" | "taken" | "wrong" | "unavailable";

/** Sign-in and sign-up copy. The button labels come from PREFS_COPY (signIn, signUp, accountsOff). */
export interface AccountCopy {
  username: string;
  password: string;
  usernameHint: string;
  passwordHint: string;
  wait: string;
  haveAccount: string;
  or: string;
  guest: string;
  guestNote: string;
  errors: Record<Exclude<AccountError, "disabled">, string>;
}

export const ACCOUNT_COPY: Record<Locale, AccountCopy> = {
  en: {
    username: "Username",
    password: "Password",
    usernameHint: "3–24 letters (a–z), numbers, underscores or hyphens.",
    passwordHint: "Use at least 12 characters.",
    wait: "Please wait…",
    haveAccount: "Already have an account? Sign in",
    or: "or",
    guest: "Continue as a guest",
    guestNote: "No account needed. Everything works as a guest.",
    errors: {
      rateLimited: "Too many attempts. Try again in a few minutes.",
      invalid: "Enter a username with 3–24 letters, numbers, underscores or hyphens and a password with 12–128 characters.",
      taken: "That username is unavailable.",
      wrong: "The username or password is incorrect.",
      unavailable: "Accounts are temporarily unavailable. Try again, or continue as a guest.",
    },
  },
  hi: {
    username: "यूज़रनेम",
    password: "पासवर्ड",
    usernameHint: "3–24 अंग्रेज़ी अक्षर (a–z), अंक, अंडरस्कोर या हाइफ़न।",
    passwordHint: "कम से कम 12 अक्षर रखें।",
    wait: "कृपया रुकें…",
    haveAccount: "पहले से खाता है? साइन इन करें",
    or: "या",
    guest: "मेहमान के रूप में जारी रखें",
    guestNote: "खाते की ज़रूरत नहीं। मेहमान के रूप में सब कुछ काम करता है।",
    errors: {
      rateLimited: "बहुत ज़्यादा कोशिशें हुईं। कुछ मिनट बाद फिर कोशिश करें।",
      invalid: "3–24 अंग्रेज़ी अक्षरों, अंकों, अंडरस्कोर या हाइफ़न का यूज़रनेम और 12–128 अक्षरों का पासवर्ड डालें।",
      taken: "यह यूज़रनेम उपलब्ध नहीं है।",
      wrong: "यूज़रनेम या पासवर्ड ग़लत है।",
      unavailable: "खाते अभी उपलब्ध नहीं हैं। फिर कोशिश करें, या मेहमान के रूप में जारी रखें।",
    },
  },
  kn: {
    username: "ಬಳಕೆದಾರ ಹೆಸರು",
    password: "ಪಾಸ್‌ವರ್ಡ್",
    usernameHint: "3–24 ಇಂಗ್ಲಿಷ್ ಅಕ್ಷರಗಳು (a–z), ಅಂಕಿಗಳು, ಅಂಡರ್‌ಸ್ಕೋರ್ ಅಥವಾ ಹೈಫನ್.",
    passwordHint: "ಕನಿಷ್ಠ 12 ಅಕ್ಷರಗಳನ್ನು ಬಳಸಿ.",
    wait: "ದಯವಿಟ್ಟು ನಿರೀಕ್ಷಿಸಿ…",
    haveAccount: "ಈಗಾಗಲೇ ಖಾತೆ ಇದೆಯೇ? ಸೈನ್ ಇನ್ ಮಾಡಿ",
    or: "ಅಥವಾ",
    guest: "ಅತಿಥಿಯಾಗಿ ಮುಂದುವರಿಯಿರಿ",
    guestNote: "ಖಾತೆ ಬೇಕಿಲ್ಲ. ಅತಿಥಿಯಾಗಿ ಎಲ್ಲವೂ ಕೆಲಸ ಮಾಡುತ್ತದೆ.",
    errors: {
      rateLimited: "ತುಂಬಾ ಪ್ರಯತ್ನಗಳಾಗಿವೆ. ಕೆಲವು ನಿಮಿಷಗಳ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
      invalid: "3–24 ಇಂಗ್ಲಿಷ್ ಅಕ್ಷರಗಳು, ಅಂಕಿಗಳು, ಅಂಡರ್‌ಸ್ಕೋರ್ ಅಥವಾ ಹೈಫನ್ ಇರುವ ಬಳಕೆದಾರ ಹೆಸರು ಮತ್ತು 12–128 ಅಕ್ಷರಗಳ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ.",
      taken: "ಈ ಬಳಕೆದಾರ ಹೆಸರು ಲಭ್ಯವಿಲ್ಲ.",
      wrong: "ಬಳಕೆದಾರ ಹೆಸರು ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ತಪ್ಪಾಗಿದೆ.",
      unavailable: "ಖಾತೆಗಳು ಸದ್ಯಕ್ಕೆ ಲಭ್ಯವಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ, ಅಥವಾ ಅತಿಥಿಯಾಗಿ ಮುಂದುವರಿಯಿರಿ.",
    },
  },
  ta: {
    username: "பயனர்பெயர்",
    password: "கடவுச்சொல்",
    usernameHint: "3–24 ஆங்கில எழுத்துகள் (a–z), எண்கள், அடிக்கோடு அல்லது ஹைபன்.",
    passwordHint: "குறைந்தது 12 எழுத்துகளைப் பயன்படுத்தவும்.",
    wait: "காத்திருக்கவும்…",
    haveAccount: "ஏற்கெனவே கணக்கு உள்ளதா? உள்நுழையவும்",
    or: "அல்லது",
    guest: "விருந்தினராகத் தொடரவும்",
    guestNote: "கணக்கு தேவையில்லை. விருந்தினராக எல்லாமே வேலை செய்யும்.",
    errors: {
      rateLimited: "அதிக முயற்சிகள். சில நிமிடங்களுக்குப் பிறகு மீண்டும் முயலவும்.",
      invalid: "3–24 ஆங்கில எழுத்துகள், எண்கள், அடிக்கோடு அல்லது ஹைபன் கொண்ட பயனர்பெயரையும் 12–128 எழுத்துகள் கொண்ட கடவுச்சொல்லையும் உள்ளிடவும்.",
      taken: "இந்தப் பயனர்பெயர் கிடைக்கவில்லை.",
      wrong: "பயனர்பெயர் அல்லது கடவுச்சொல் தவறு.",
      unavailable: "கணக்குகள் தற்போது கிடைக்கவில்லை. மீண்டும் முயலவும், அல்லது விருந்தினராகத் தொடரவும்.",
    },
  },
  te: {
    username: "యూజర్‌నేమ్",
    password: "పాస్‌వర్డ్",
    usernameHint: "3–24 ఇంగ్లీష్ అక్షరాలు (a–z), అంకెలు, అండర్‌స్కోర్ లేదా హైఫన్.",
    passwordHint: "కనీసం 12 అక్షరాలు వాడండి.",
    wait: "దయచేసి వేచి ఉండండి…",
    haveAccount: "ఇప్పటికే ఖాతా ఉందా? సైన్ ఇన్ చేయండి",
    or: "లేదా",
    guest: "అతిథిగా కొనసాగండి",
    guestNote: "ఖాతా అవసరం లేదు. అతిథిగా అన్నీ పనిచేస్తాయి.",
    errors: {
      rateLimited: "చాలా ప్రయత్నాలు జరిగాయి. కొన్ని నిమిషాల తర్వాత మళ్లీ ప్రయత్నించండి.",
      invalid: "3–24 ఇంగ్లీష్ అక్షరాలు, అంకెలు, అండర్‌స్కోర్ లేదా హైఫన్ ఉన్న యూజర్‌నేమ్, 12–128 అక్షరాల పాస్‌వర్డ్ ఇవ్వండి.",
      taken: "ఈ యూజర్‌నేమ్ అందుబాటులో లేదు.",
      wrong: "యూజర్‌నేమ్ లేదా పాస్‌వర్డ్ తప్పు.",
      unavailable: "ఖాతాలు ప్రస్తుతం అందుబాటులో లేవు. మళ్లీ ప్రయత్నించండి, లేదా అతిథిగా కొనసాగండి.",
    },
  },
  mr: {
    username: "यूजरनेम",
    password: "पासवर्ड",
    usernameHint: "3–24 इंग्रजी अक्षरे (a–z), अंक, अंडरस्कोर किंवा हायफन.",
    passwordHint: "किमान 12 अक्षरे वापरा.",
    wait: "कृपया थांबा…",
    haveAccount: "आधीच खाते आहे? साइन इन करा",
    or: "किंवा",
    guest: "पाहुणे म्हणून पुढे जा",
    guestNote: "खात्याची गरज नाही. पाहुणे म्हणून सर्व काही चालते.",
    errors: {
      rateLimited: "खूप प्रयत्न झाले. काही मिनिटांनी पुन्हा प्रयत्न करा.",
      invalid: "3–24 इंग्रजी अक्षरे, अंक, अंडरस्कोर किंवा हायफन असलेले यूजरनेम आणि 12–128 अक्षरांचा पासवर्ड टाका.",
      taken: "हे यूजरनेम उपलब्ध नाही.",
      wrong: "यूजरनेम किंवा पासवर्ड चुकीचा आहे.",
      unavailable: "खाती सध्या उपलब्ध नाहीत. पुन्हा प्रयत्न करा, किंवा पाहुणे म्हणून पुढे जा.",
    },
  },
};
