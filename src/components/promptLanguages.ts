"use client";

export type PromptLanguageCode =
  | "en"
  | "hinglish"
  | "hi"
  | "kn"
  | "ta"
  | "te"
  | "bn"
  | "mr";

export interface PromptLanguage {
  code: PromptLanguageCode;
  label: string;
  shortLabel: string;
  placeholder: string;
  submitLabel: string;
  helperLabel: string;
  examples: readonly [string, string];
}

export const PROMPT_LANGUAGES: readonly PromptLanguage[] = [
  {
    code: "en",
    label: "English",
    shortLabel: "EN",
    placeholder: "Where, when, and how much? Describe your trip in one line.",
    submitLabel: "Plan my trip",
    helperLabel: "Language",
    examples: [
      "Airport to Indiranagar at 10 pm, 2 days, ₹3,000 budget",
      "Weekend trip in Bengaluru under ₹2,500, night rules on",
    ],
  },
  {
    code: "hinglish",
    label: "Hinglish",
    shortLabel: "HI-EN",
    placeholder: "Kahaan, kab, aur kitna budget? Apna trip ek line mein batao.",
    submitLabel: "Mera trip plan karo",
    helperLabel: "Bhasha",
    examples: [
      "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye",
      "MG Road se Koramangala sham 7 baje, sasta aur safe option batao",
    ],
  },
  {
    code: "hi",
    label: "हिन्दी (Hindi)",
    shortLabel: "हिन्दी",
    placeholder: "कहाँ, कब और कितना बजट? अपनी यात्रा एक वाक्य में लिखें।",
    submitLabel: "मेरा ट्रिप प्लान करें",
    helperLabel: "भाषा",
    examples: [
      "एयरपोर्ट से इंदिरानगर रात 10 बजे, 2 दिन बेंगलुरु घूमना है, बजट ₹3,000, सुरक्षित यात्रा",
      "एमजी रोड से कोरमंगला शाम 7 बजे, सबसे सस्ता और सुरक्षित रास्ता बताओ",
    ],
  },
  {
    code: "kn",
    label: "ಕನ್ನಡ (Kannada)",
    shortLabel: "ಕನ್ನಡ",
    placeholder: "ಎಲ್ಲಿಗೆ, ಯಾವಾಗ, ಮತ್ತು ಎಷ್ಟು ಬಜೆಟ್? ನಿಮ್ಮ ಪ್ರವಾಸವನ್ನು ಒಂದು ಸಾಲಿನಲ್ಲಿ ಬರೆಯಿರಿ.",
    submitLabel: "ನನ್ನ ಪ್ರವಾಸ ಯೋಜಿಸಿ",
    helperLabel: "ಭಾಷೆ",
    examples: [
      "ಏರ್‌ಪೋರ್ಟ್‌ನಿಂದ ಇಂದಿರಾನಗರಕ್ಕೆ ರಾತ್ರಿ 10 ಗಂಟೆಗೆ, 2 ದಿನ ಬೆಂಗಳೂರು ಪ್ರವಾಸ, ₹3,000 ಬಜೆಟ್",
      "ಎಂಜಿ ರೋಡ್‌ನಿಂದ ಕೋರಮಂಗಲಕ್ಕೆ ಸಂಜೆ 7 ಗಂಟೆಗೆ, ಕಡಿಮೆ ವೆಚ್ಚದ ಸುರಕ್ಷಿತ ಪ್ರಯಾಣ",
    ],
  },
  {
    code: "ta",
    label: "தமிழ் (Tamil)",
    shortLabel: "தமிழ்",
    placeholder: "எங்கே, எப்போது, எவ்வளவு பட்ஜெட்? உங்கள் பயணத்தை ஒரு வரியில் எழுதுங்கள்.",
    submitLabel: "என் பயணத்தைத் திட்டமிடு",
    helperLabel: "மொழி",
    examples: [
      "விமான நிலையத்திலிருந்து இந்திராநகர் இரவு 10 மணிக்கு, 2 நாட்கள் பெங்களூரு, ₹3,000 பட்ஜெட்",
      "எம்ஜி ரோடிலிருந்து கோரமங்களா மாலை 7 மணிக்கு, பாதுகாப்பான மலிவான பயணம்",
    ],
  },
  {
    code: "te",
    label: "తెలుగు (Telugu)",
    shortLabel: "తెలుగు",
    placeholder: "ఎక్కడికి, ఎప్పుడు, ఎంత బడ్జెట్? మీ ప్రయాణాన్ని ఒక వాక్యంలో రాయండి.",
    submitLabel: "నా ట్రిప్ ప్లాన్ చేయండి",
    helperLabel: "భాష",
    examples: [
      "ఎయిర్‌పోర్ట్ నుండి ఇందిరానగర్ రాత్రి 10 గంటలకు, 2 రోజులు బెంగళూరు, ₹3,000 బడ్జెట్",
      "ఎంజీ రోడ్ నుండి కోరమంగళ సాయంత్రం 7 గంటలకు, సురక్షితమైన తక్కువ ఖర్చు ప్రయాణం",
    ],
  },
  {
    code: "bn",
    label: "বাংলা (Bengali)",
    shortLabel: "বাংলা",
    placeholder: "কোথায়, কখন এবং কত বাজেট? আপনার ভ্রমণ এক লাইনে লিখুন।",
    submitLabel: "আমার ট্রিপ প্ল্যান করুন",
    helperLabel: "ভাষা",
    examples: [
      "এয়ারপোর্ট থেকে ইন্দিরানগর রাত ১০টায়, ২ দিন বেঙ্গালুরু ঘোরা, ₹৩,০০০ বাজেট",
      "এমজি রোড থেকে কোরামঙ্গলা সন্ধ্যা ৭টায়, নিরাপদ ও কম খরচের যাতায়াত",
    ],
  },
  {
    code: "mr",
    label: "मराठी (Marathi)",
    shortLabel: "मराठी",
    placeholder: "कुठे, केव्हा आणि किती बजेट? तुमचा प्रवास एका ओळीत लिहा.",
    submitLabel: "माझी सहल प्लॅन करा",
    helperLabel: "भाषा",
    examples: [
      "एअरपोर्टवरून इंदिरानगर रात्री १० वाजता, २ दिवस बेंगळुरू, ₹३,००० बजेट, सुरक्षित प्रवास",
      "एमजी रोडवरून कोरमंगला संध्याकाळी ७ वाजता, स्वस्त आणि सुरक्षित पर्याय सांगा",
    ],
  },
] as const;

export const PROMPT_LANG_STORAGE_KEY = "sj_prompt_lang";

export function getPromptLanguage(code: string | null | undefined): PromptLanguage {
  return PROMPT_LANGUAGES.find((l) => l.code === code) ?? PROMPT_LANGUAGES[0];
}
