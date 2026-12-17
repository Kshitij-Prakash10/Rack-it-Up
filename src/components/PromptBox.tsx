"use client";

import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { useI18n } from "@/i18n/client";
import {
  PROMPT_LANGUAGES,
  PROMPT_LANG_STORAGE_KEY,
  type PromptLanguageCode,
  getPromptLanguage,
} from "./promptLanguages";
import {
  lookupOfflineWord,
  supportsTransliteration,
  transliterateTextWords,
  transliterateWord,
} from "./transliterate";
import { MicIcon } from "./icons";
import { useVoiceInput } from "./useVoiceInput";
import { Button, Spinner } from "./ui";

export const HERO_PROMPTS = [
  "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye",
  "Airport to Indiranagar at 10 pm, 2 days, ₹3,000 budget",
] as const;

const langListeners = new Set<() => void>();

function readSavedLang(): PromptLanguageCode {
  if (typeof window === "undefined") return "en";
  try {
    const raw = window.localStorage.getItem(PROMPT_LANG_STORAGE_KEY);
    return getPromptLanguage(raw).code;
  } catch {
    return "en";
  }
}

function subscribeLang(listener: () => void) {
  langListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === PROMPT_LANG_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    langListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getLangServerSnapshot(): PromptLanguageCode {
  return "en";
}

function setSavedLang(code: PromptLanguageCode) {
  try {
    window.localStorage.setItem(PROMPT_LANG_STORAGE_KEY, code);
  } catch {
    // ignore storage quota errors
  }
  langListeners.forEach((listener) => listener());
}

export function PromptBox({
  initial = "",
  onSubmit,
  busy = false,
  submitLabel,
  autoFocus = false,
}: {
  initial?: string;
  onSubmit: (text: string) => void;
  busy?: boolean;
  submitLabel?: string;
  autoFocus?: boolean;
}) {
  const { t } = useI18n();
  const [text, setText] = useState(initial);
  const [autoConvert, setAutoConvert] = useState(true);
  const [converting, setConverting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const langCode = useSyncExternalStore(subscribeLang, readSavedLang, getLangServerSnapshot);
  const activeLang = getPromptLanguage(langCode);
  const canTransliterate = supportsTransliteration(activeLang.code);
  const trimmed = text.trim();
  const voice = useVoiceInput(activeLang.code, setText);
  const { cancel: cancelVoice } = voice;

  const handleLangChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    cancelVoice();
    setSavedLang(e.target.value as PromptLanguageCode);
  }, [cancelVoice]);

  /** Convert the English word just before the caret when the user hits Space. */
  const handleKeyDown = useCallback(
    async (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (trimmed && !busy) {
          cancelVoice();
          onSubmit(trimmed.slice(0, 500));
        }
        return;
      }

      if (e.key === " " && canTransliterate && autoConvert) {
        const el = e.currentTarget;
        const pos = el.selectionStart ?? text.length;
        const before = text.slice(0, pos);
        const match = before.match(/([a-zA-Z]+)$/);
        if (!match) return;

        const word = match[1];
        const wordStart = pos - word.length;

        // 1. Instant 0ms conversion for cached / common travel words
        const instant = lookupOfflineWord(word, activeLang.code);
        if (instant && instant !== word) {
          e.preventDefault();
          const updated = text.slice(0, wordStart) + instant + " " + text.slice(pos);
          const nextCursor = wordStart + instant.length + 1;
          setText(updated);
          window.requestAnimationFrame(() => {
            if (textareaRef.current) {
              textareaRef.current.selectionStart = nextCursor;
              textareaRef.current.selectionEnd = nextCursor;
            }
          });
          return;
        }

        // 2. Otherwise let the space insert normally and convert via /api/transliterate
        const converted = await transliterateWord(word, activeLang.code);
        if (!converted || converted === word) return;

        setText((current) => {
          const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const re = new RegExp(`(^|\\s)${escaped}(?=\\s|$)`);
          if (!re.test(current)) return current;
          return current.replace(re, `$1${converted}`);
        });
      }
    },
    [activeLang.code, autoConvert, busy, canTransliterate, cancelVoice, onSubmit, text, trimmed],
  );

  const handleConvertAll = useCallback(async () => {
    if (!canTransliterate || !text.trim() || converting) return;
    setConverting(true);
    try {
      const converted = await transliterateTextWords(text, activeLang.code);
      setText(converted);
    } finally {
      setConverting(false);
    }
  }, [activeLang.code, canTransliterate, converting, text]);

  const buttonText = submitLabel ?? (activeLang.code === "en" ? t.prompt.submit : activeLang.submitLabel);
  const placeholderText = activeLang.code === "en" ? t.prompt.placeholder : activeLang.placeholder;
  const hasEnglishWords = canTransliterate && /[a-zA-Z]{2,}/.test(text);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (trimmed && !busy) {
          cancelVoice();
          onSubmit(trimmed.slice(0, 500));
        }
      }}
      className="rounded-[22px] border border-[var(--line-soft)] bg-card p-2 shadow-[var(--lift-soft)] transition-[border-color,box-shadow] duration-200 focus-within:border-2 focus-within:border-ink focus-within:shadow-[var(--lift-press)]"
    >
      {/* Multilingual language selector + English-keyboard transliteration bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-2 pb-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5 text-metro"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            <span>{activeLang.helperLabel}:</span>
          </span>

          {canTransliterate && (
            <button
              type="button"
              onClick={() => setAutoConvert((v) => !v)}
              aria-pressed={autoConvert}
              title="Type using your English keyboard and press Space to convert words automatically"
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-colors ${
                autoConvert
                  ? "border-leaf/35 bg-leaf-soft text-leaf"
                  : "border-line bg-paper text-ink-soft hover:text-ink"
              }`}
            >
              <span>EN → {activeLang.shortLabel}</span>
              <span>{autoConvert ? "ON" : "OFF"}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {hasEnglishWords && (
            <button
              type="button"
              onClick={handleConvertAll}
              disabled={converting}
              className="rounded-full border border-auto-deep/40 bg-auto/25 px-2.5 py-1 text-[11px] font-bold text-ink transition-colors hover:bg-auto/45 disabled:opacity-60"
            >
              {converting ? "Converting…" : `Convert to ${activeLang.shortLabel}`}
            </button>
          )}

          <label htmlFor="prompt-language-select" className="sr-only">
            Select chatbot language
          </label>
          <select
            id="prompt-language-select"
            value={activeLang.code}
            onChange={handleLangChange}
            className="rounded-full border border-metro/35 bg-metro-soft px-3 py-1 text-xs font-bold text-metro transition-colors hover:border-metro focus:border-metro focus:outline-none focus:ring-2 focus:ring-metro/25"
          >
            {PROMPT_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code} className="bg-card text-ink">
                {lang.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {canTransliterate && autoConvert && (
        <p className="px-3 pt-1.5 text-[11px] font-medium text-ink-soft">
          Tip: Type in <strong className="text-ink">English</strong> on your keyboard and press{" "}
          <kbd className="rounded border border-line bg-paper px-1 py-0.5 font-sans text-[10px] font-bold text-ink">
            Space
          </kbd>{" "}
          — words automatically convert to <strong className="text-metro">{activeLang.label}</strong>.
        </p>
      )}

      <label htmlFor="trip-prompt" className="sr-only">
        {t.prompt.label}
      </label>
      <textarea
        ref={textareaRef}
        id="trip-prompt"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        rows={2}
        maxLength={500}
        autoFocus={autoFocus}
        placeholder={placeholderText}
        className="block min-h-[7.5rem] sm:min-h-0 w-full resize-none rounded-2xl bg-transparent px-3 py-2.5 text-[17px] leading-snug text-ink placeholder:text-ink-soft/70 focus:outline-none"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1">
        <div className="flex min-w-0 max-w-full flex-wrap gap-1.5">
          {activeLang.examples.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setText(p)}
              className="max-w-full rounded-2xl border border-metro/25 bg-metro-soft px-3 py-1 text-left text-[13px] text-metro hover:border-metro"
              title={p}
            >
              “{p}”
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {voice.supported ? (
            <Button variant="secondary" aria-pressed={voice.listening} disabled={busy} onClick={() => (voice.listening ? voice.stop() : voice.start(text))}>
              {voice.listening ? <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-xs bg-signal" /> : <MicIcon size={15} className="text-metro" />}
              {voice.listening ? t.prompt.stop : t.prompt.speak}
            </Button>
          ) : null}
          <Button type="submit" disabled={!trimmed || busy}>
            {busy ? <Spinner /> : null}
            {buttonText}
          </Button>
        </div>
      </div>
      {voice.listening || voice.error ? (
        <p role="status" className="px-3 pb-1 text-xs text-ink-soft">
          {voice.listening ? t.prompt.listening : voice.error === "blocked" ? t.prompt.micBlocked : t.prompt.voiceFailed}
        </p>
      ) : null}
    </form>
  );
}
