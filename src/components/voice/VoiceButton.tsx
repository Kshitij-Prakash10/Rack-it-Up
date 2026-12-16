"use client";

import { useCallback, useRef } from "react";
import { joinTranscript } from "./speech";
import { useVoiceInput, useVoiceSupported } from "./useVoiceInput";

/**
 * Mic button for any text box. While you speak, the words appear live after what you already typed.
 * `getText` reads the box when listening starts; `setText` receives the combined text.
 */
export function VoiceButton({
  lang,
  getText,
  setText,
  onDone,
  size = "md",
  className = "",
}: {
  lang: string;
  getText: () => string;
  setText: (text: string) => void;
  onDone?: (text: string) => void;
  size?: "sm" | "md";
  className?: string;
}) {
  const supported = useVoiceSupported();
  const base = useRef("");
  const voice = useVoiceInput({
    lang,
    onUpdate: useCallback(
      ({ final, interim, done }) => {
        const text = joinTranscript(base.current, `${final} ${interim}`);
        setText(text);
        if (done && final) onDone?.(text);
      },
      [setText, onDone],
    ),
  });

  const dim = size === "sm" ? "h-9 w-9" : "h-11 w-11";
  const ring = 1 + voice.level * 0.9;

  if (!supported) {
    return (
      <button type="button" disabled title="Voice input works in Chrome, Edge and Safari" aria-label="Voice input isn't available in this browser" className={`grid ${dim} shrink-0 cursor-not-allowed place-items-center rounded-full border border-line text-ink-soft opacity-50 ${className}`}>
        <MicIcon />
      </button>
    );
  }

  return (
    <span className={`relative inline-flex items-center ${className}`}>
      <button
        type="button"
        data-no-spark
        onClick={() => {
          if (!voice.listening) base.current = getText();
          voice.toggle();
        }}
        aria-pressed={voice.listening}
        aria-label={voice.listening ? "Stop voice input" : "Speak instead of typing"}
        title={voice.listening ? "Listening — tap to stop (or press Esc)" : "Speak instead of typing"}
        className={`relative grid ${dim} shrink-0 place-items-center rounded-full border-2 transition-colors ${
          voice.listening ? "border-[#e0569b] bg-[#e0569b] text-white" : "border-metro/40 bg-metro-soft text-metro hover:border-metro"
        }`}
      >
        {voice.listening ? (
          <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full bg-[#e0569b]/35 transition-transform duration-100" style={{ transform: `scale(${ring})` }} />
        ) : null}
        <span className="relative"><MicIcon /></span>
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {voice.listening ? "Listening" : ""}
      </span>
      {voice.listening || voice.error ? (
        <span className={`absolute left-1/2 top-full z-20 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold shadow ${voice.error && !voice.listening ? "bg-signal-soft text-ink" : "bg-ink text-paper"}`}>
          {voice.listening ? (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="flex h-3 items-end gap-[2px]">
                {[0.5, 1, 0.7].map((k, i) => (
                  <span key={i} className="w-[3px] rounded-full bg-[#e0569b] transition-[height] duration-100" style={{ height: `${Math.max(3, voice.level * 12 * k + (voice.speaking ? 3 : 0))}px` }} />
                ))}
              </span>
              {voice.speaking ? "Hearing you…" : "Listening · noise filter on"}
            </span>
          ) : (
            voice.error
          )}
        </span>
      ) : null}
    </span>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8" />
    </svg>
  );
}
