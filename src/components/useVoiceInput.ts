"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { PromptLanguageCode } from "./promptLanguages";

/** The parts of the browser's Web Speech API that are used here. */
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

function recognitionCtor(): (new () => Recognition) | undefined {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** Hinglish is recognised as Hindi: it follows mixed Hindi-English speech better than en-IN. */
const SPEECH_LANG: Record<PromptLanguageCode, string> = {
  en: "en-IN", hinglish: "hi-IN", hi: "hi-IN", kn: "kn-IN", ta: "ta-IN", te: "te-IN", bn: "bn-IN", mr: "mr-IN",
};

const noSubscribe = () => () => {};

/** Speak-to-type. `supported` is false on the server and in browsers without speech recognition. */
export function useVoiceInput(language: PromptLanguageCode, onText: (text: string) => void) {
  const supported = useSyncExternalStore(noSubscribe, () => Boolean(recognitionCtor()), () => false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<"blocked" | "failed" | null>(null);
  const current = useRef<Recognition | null>(null);

  useEffect(() => () => current.current?.abort(), []);

  /** Stop and ignore anything still on its way, e.g. once the form is sent. */
  const cancel = useCallback(() => {
    const r = current.current;
    if (!r) return;
    current.current = null;
    r.onresult = null;
    r.abort();
    setListening(false);
  }, []);

  const stop = useCallback(() => current.current?.stop(), []);

  /** `typed` is what is already in the box; speech is added after it. */
  const start = useCallback((typed: string) => {
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    current.current?.abort();
    const r = new Ctor();
    r.lang = SPEECH_LANG[language];
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => {
      const heard = Array.from(e.results, (result) => result[0].transcript).join(" ").trim();
      onText([typed.trim(), heard].filter(Boolean).join(" "));
    };
    r.onerror = (e) => {
      if (e.error !== "aborted") setError(e.error === "not-allowed" || e.error === "service-not-allowed" ? "blocked" : "failed");
    };
    r.onend = () => {
      if (current.current === r) setListening(false);
    };
    current.current = r;
    setError(null);
    setListening(true);
    try {
      r.start();
    } catch {
      setListening(false);
      setError("failed");
    }
  }, [language, onText]);

  return { supported, listening, error, start, stop, cancel };
}
