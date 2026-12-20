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
import { Button, Spinner } from "./ui";
import { speechLang } from "./voice/speech";
import { VoiceButton } from "./voice/VoiceButton";

export const HERO_PROMPTS = [
  "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye",
  "Airport to Indiranagar at 10 pm, 2 days, ₹3,000 budget",
] as const;

const langListeners = new Set<() => void>();

/** The language the traveller picked for the prompt, or null to follow the app's language. */
function readSavedLang(): PromptLanguageCode | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PROMPT_LANG_STORAGE_KEY);
    return raw ? getPromptLanguage(raw).code : null;
  } catch {
    return null;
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

function getLangServerSnapshot(): PromptLanguageCode | null {
  return null;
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
  const { t, locale } = useI18n();
  const [text, setText] = useState(initial);
  const [autoConvert, setAutoConvert] = useState(true);
  const [converting, setConverting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const langCode = useSyncExternalStore(subscribeLang, readSavedLang, getLangServerSnapshot) ?? locale;
  const activeLang = getPromptLanguage(langCode);
  const canTransliterate = supportsTransliteration(activeLang.code);
  const trimmed = text.trim();

  const handleLangChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setSavedLang(e.target.value as PromptLanguageCode);
  }, []);

  /** Convert the English word just before the caret when the user hits Space. */
  const handleKeyDown = useCallback(
    async (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (trimmed && !busy) onSubmit(trimmed.slice(0, 500));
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
    [activeLang.code, autoConvert, busy, canTransliterate, onSubmit, text, trimmed],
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
        if (trimmed && !busy) onSubmit(trimmed.slice(0, 500));
      }}
      className="rounded-[20px] border border-line bg-card p-2.5 shadow-[var(--lift-soft)] transition-[border-color,box-shadow] duration-[var(--t-panel)] focus-within:border-metro focus-within:ring-2 focus-within:ring-metro/20"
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
              title={t.ui.prompt.autoTitle}
              className={`inline-flex items-center gap-1 rounded-[10px] border px-2.5 py-0.5 text-[11px] font-bold transition-colors ${
                autoConvert
                  ? "border-leaf/35 bg-leaf-soft text-leaf"
                  : "border-line bg-paper text-ink-soft hover:text-ink"
              }`}
            >
              <span>EN → {activeLang.shortLabel}</span>
              <span>{autoConvert ? t.ui.prompt.on : t.ui.prompt.off}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {hasEnglishWords && (
            <button
              type="button"
              onClick={handleConvertAll}
              disabled={converting}
              className="rounded-[10px] border border-auto-deep/40 bg-auto/25 px-2.5 py-1 text-[11px] font-bold text-ink transition-colors hover:bg-auto/45 disabled:opacity-60"
            >
              {converting ? t.ui.prompt.converting : t.ui.prompt.convert(activeLang.shortLabel)}
            </button>
          )}

          <label htmlFor="prompt-language-select" className="sr-only">
            {t.ui.prompt.selectLang}
          </label>
          <select
            id="prompt-language-select"
            value={activeLang.code}
            onChange={handleLangChange}
            className="rounded-[10px] border border-metro/30 bg-elevated px-3 py-1 text-xs font-bold text-metro transition-colors hover:border-metro focus:border-metro focus:outline-none focus:ring-2 focus:ring-metro/25"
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
        <p className="px-3 pt-1.5 text-[11px] font-medium leading-relaxed text-ink-soft">
          {t.ui.prompt.tip} <strong className="text-ink">{t.ui.prompt.tipEnglish}</strong> {t.ui.prompt.tipPress}{" "}
          <kbd className="rounded border border-line bg-paper px-1 py-0.5 font-sans text-[10px] font-bold text-ink">
            {t.ui.prompt.tipSpace}
          </kbd>{" "}
          {t.ui.prompt.tipEnd} <strong className="text-metro">{activeLang.label}</strong>.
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
        className="block max-h-56 w-full resize-none rounded-[12px] bg-transparent px-3 py-3 text-[17px] leading-relaxed text-ink [field-sizing:content] placeholder:text-ink-soft/75 focus:outline-none max-sm:min-h-[5.6rem]"
      />
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-1.5 pb-1 pt-1">
        <div className="flex min-w-0 max-w-full flex-wrap gap-1.5">
          {activeLang.examples.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setText(p)}
              className="max-w-full whitespace-normal break-words rounded-[12px] border border-line bg-elevated/80 px-3 py-1.5 text-left text-[13px] leading-relaxed text-ink transition-colors hover:border-metro/60 hover:text-metro"
              title={p}
            >
              “{p}”
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <VoiceButton
            lang={speechLang(activeLang.code)}
            getText={() => textareaRef.current?.value ?? text}
            setText={setText}
          />
          <Button type="submit" disabled={!trimmed || busy}>
            {busy ? <Spinner /> : null}
            {buttonText}
          </Button>
        </div>
      </div>
    </form>
  );
}
