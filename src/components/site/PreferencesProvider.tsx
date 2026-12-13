"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

const english = {
  brand: "SmartJourney AI",
  home: "Home",
  plan: "Plan",
  move: "Move",
  match: "Match",
  account: "Account",
  savedTrips: "Saved trips",
  signIn: "Sign in",
  signOut: "Sign out",
  nowInBengaluru: "Now in Bengaluru",
  heroTitle: "Kahaan jaana hai?",
  heroDescription: "Tell us the trip in one line. We plan your days, compare ways to travel, explain the trade-offs, and help you find a ride to share.",
  planLine: "One sentence in, a day-by-day plan out.",
  planBody: "Add your budget, trip length and interests. We calculate the costs in code.",
  moveLine: "Metro, bus, auto, cab or walk — ranked with a reason.",
  moveBody: "Compare fare, time and estimated CO2 for each Bengaluru leg.",
  matchLine: "Someone on the same leg? Split the fare.",
  matchBody: "Find fictional demo profiles on your route and see an estimated fare split.",
  open: "Open",
  bannerTitle: "A referee, not a reseller.",
  bannerBody: "The AI reads your request and writes an explanation; fares, minutes and CO2 are computed in code. Estimates are marked ~₹ est.",
  capabilityEnglish: "Hinglish and English trip prompts",
  capabilityNight: "Night-aware ranking after 21:00",
  capabilityBudget: "Change the budget and compare the itinerary",
  capabilityCo2: "Compare CO2 with the all-cab estimate",
  describeTrip: "Describe your trip",
  promptPlaceholder: "Where, when, how much? Hinglish ya English — dono chalega.",
  planMyTrip: "Plan my trip",
  compareRides: "Compare rides",
  findCompanions: "Find ride partners",
  language: "Language",
  themeLight: "Switch to light mode",
  themeDark: "Switch to dark mode",
  footerDisclaimer: "Traffic is an estimate, not live data. Companion profiles are fictional demo data. Use your own judgement when travelling.",
  planDescription: "Describe your trip in one line — city, days, budget, night travel and interests.",
  moveDescription: "Compare ways to make one trip on fare, time, estimated traffic and CO2.",
  matchDescription: "Find demo profiles on the same route and time to estimate a shared fare.",
} as const;

type MessageKey = keyof typeof english;
type Locale = "en" | "hi" | "hinglish";
type ThemePreference = "light" | "dark" | "system";

const messages: Record<Locale, Record<MessageKey, string>> = {
  en: english,
  hi: {
    brand: "SmartJourney AI",
    home: "होम",
    plan: "योजना",
    move: "सफ़र",
    match: "साथी",
    account: "खाता",
    savedTrips: "सेव की गई यात्राएँ",
    signIn: "लॉग इन",
    signOut: "लॉग आउट",
    nowInBengaluru: "अभी बेंगलुरु में",
    heroTitle: "कहाँ जाना है?",
    heroDescription: "अपनी यात्रा एक पंक्ति में बताइए। हम दिनवार योजना बनाएँगे, सफ़र के विकल्प और उनके खर्च समझाएँगे, और साथ सफ़र बाँटने का विकल्प दिखाएँगे।",
    planLine: "एक वाक्य से दिनवार यात्रा योजना।",
    planBody: "बजट, दिनों और रुचियों के आधार पर खर्च कोड से जोड़ते हैं।",
    moveLine: "मेट्रो, बस, ऑटो, कैब या पैदल — कारण सहित क्रम में।",
    moveBody: "बेंगलुरु के हर सफ़र का किराया, समय और अनुमानित CO2 तुलना करें।",
    matchLine: "उसी रास्ते पर कोई और? किराया बाँटें।",
    matchBody: "रास्ते पर काल्पनिक डेमो प्रोफ़ाइल देखें और किराया बाँटने का अनुमान पाएँ।",
    open: "खोलें",
    bannerTitle: "निष्पक्ष सलाहकार, टिकट बेचने वाला नहीं।",
    bannerBody: "AI आपके अनुरोध को समझकर कारण लिखता है; किराया, समय और CO2 कोड से निकाले जाते हैं। अनुमान ~₹ est. से चिह्नित हैं।",
    capabilityEnglish: "हिंग्लिश और अंग्रेज़ी में अनुरोध",
    capabilityNight: "रात 21:00 के बाद सतर्क रैंकिंग",
    capabilityBudget: "बजट बदलकर योजना की तुलना करें",
    capabilityCo2: "CO2 की तुलना केवल कैब वाले अनुमान से",
    describeTrip: "अपनी यात्रा लिखें",
    promptPlaceholder: "कहाँ, कब और कितना बजट? हिंदी, हिंग्लिश या अंग्रेज़ी में लिखें।",
    planMyTrip: "योजना बनाएँ",
    compareRides: "सफ़र के विकल्प तुलना करें",
    findCompanions: "साथी खोजें",
    language: "भाषा",
    themeLight: "लाइट मोड करें",
    themeDark: "डार्क मोड करें",
    footerDisclaimer: "ट्रैफ़िक अनुमान है, लाइव डेटा नहीं। साथी प्रोफ़ाइल काल्पनिक डेमो डेटा हैं। यात्रा के दौरान अपने विवेक का उपयोग करें।",
    planDescription: "शहर, दिन, बजट, रात का सफ़र और रुचियाँ एक पंक्ति में लिखें।",
    moveDescription: "किराए, समय, अनुमानित ट्रैफ़िक और CO2 के आधार पर सफ़र के विकल्प तुलना करें।",
    matchDescription: "उसी रास्ते और समय पर डेमो प्रोफ़ाइल देखें और साझा किराए का अनुमान पाएँ।",
  },
  hinglish: {
    brand: "SmartJourney AI",
    home: "Home",
    plan: "Plan",
    move: "Move",
    match: "Match",
    account: "Account",
    savedTrips: "Saved trips",
    signIn: "Sign in",
    signOut: "Sign out",
    nowInBengaluru: "Abhi Bengaluru mein",
    heroTitle: "Kahaan jaana hai?",
    heroDescription: "Trip ek line mein batao. Hum days ka plan banayenge, travel options compare karenge, reason samjhayenge aur ride share ka option dikhaayenge.",
    planLine: "Ek sentence se day-by-day trip plan.",
    planBody: "Budget, days aur interests add karo. Costs hum code se calculate karte hain.",
    moveLine: "Metro, bus, auto, cab ya walk — reason ke saath ranking.",
    moveBody: "Bengaluru ke har leg ka fare, time aur estimated CO2 compare karo.",
    matchLine: "Same route par koi aur? Fare split karo.",
    matchBody: "Route par fictional demo profiles dekho aur fare split ka estimate pao.",
    open: "Kholna",
    bannerTitle: "Neutral guide, ticket seller nahi.",
    bannerBody: "AI request samajhkar explanation likhta hai; fare, minutes aur CO2 code se calculate hote hain. Estimates ko ~₹ est. se mark kiya hai.",
    capabilityEnglish: "Hinglish aur English prompts",
    capabilityNight: "21:00 ke baad night-aware ranking",
    capabilityBudget: "Budget badal kar itinerary compare karo",
    capabilityCo2: "CO2 ko all-cab estimate se compare karo",
    describeTrip: "Apni trip batao",
    promptPlaceholder: "Kahaan, kab aur kitne budget mein? Hinglish ya English chalega.",
    planMyTrip: "Trip plan karo",
    compareRides: "Rides compare karo",
    findCompanions: "Ride partners dhoondo",
    language: "Language",
    themeLight: "Light mode karo",
    themeDark: "Dark mode karo",
    footerDisclaimer: "Traffic estimate hai, live data nahi. Companion profiles fictional demo data hain. Travel karte waqt apna judgement use karo.",
    planDescription: "City, days, budget, night travel aur interests ek line mein describe karo.",
    moveDescription: "Fare, time, estimated traffic aur CO2 par travel options compare karo.",
    matchDescription: "Same route aur time par demo profiles dekho aur shared fare estimate karo.",
  },
};

function applyTheme(preference: ThemePreference) {
  const dark = preference === "dark" || (preference === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  return dark;
}

interface PreferencesValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey) => string;
  isDark: boolean;
  toggleTheme: () => void;
}

const PreferencesContext = createContext<PreferencesValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>("en");
  const [theme, setTheme] = useState<ThemePreference>("system");
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const savedLocale = localStorage.getItem("sj-locale");
    if (savedLocale === "en" || savedLocale === "hi" || savedLocale === "hinglish") setLocale(savedLocale);
    const savedTheme = localStorage.getItem("sj-theme");
    const preference: ThemePreference = savedTheme === "dark" || savedTheme === "light" ? savedTheme : "system";
    setTheme(preference);
    setIsDark(applyTheme(preference));
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale === "hi" ? "hi" : "en-IN";
    localStorage.setItem("sj-locale", locale);
  }, [locale]);

  useEffect(() => {
    setIsDark(applyTheme(theme));
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setIsDark(applyTheme("system"));
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme]);

  const value = useMemo<PreferencesValue>(() => ({
    locale,
    setLocale: (next) => {
      setLocale(next);
      localStorage.setItem("sj-locale", next);
    },
    t: (key) => messages[locale][key] ?? messages.en[key],
    isDark,
    toggleTheme: () => {
      const next: ThemePreference = isDark ? "light" : "dark";
      setTheme(next);
      setIsDark(next === "dark");
      localStorage.setItem("sj-theme", next);
      applyTheme(next);
    },
  }), [locale, theme, isDark]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error("usePreferences must be used within PreferencesProvider");
  return context;
}

export type { Locale, MessageKey, ThemePreference };
