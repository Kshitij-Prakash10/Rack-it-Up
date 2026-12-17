"use client";

import { useEffect, useRef, useState } from "react";
import { lessMotion } from "@/components/motion/lessMotion";

export interface FareToken {
  kind: "digit" | "char";
  value: string;
  /** Right-to-left index among digit tokens (0 = rightmost digit, for auto-meter stagger). */
  rtlIndex: number;
}

/** Pure helper: split a formatted fare/metric string into rolling digit columns and static chars. */
export function splitFareTokens(text: string): FareToken[] {
  const chars = Array.from(text);
  const digitPositions: number[] = [];
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] >= "0" && chars[i] <= "9") digitPositions.push(i);
  }
  const totalDigits = digitPositions.length;
  let seen = 0;
  return chars.map((ch) => {
    if (ch >= "0" && ch <= "9") {
      const rtlIndex = totalDigits - 1 - seen;
      seen += 1;
      return { kind: "digit", value: ch, rtlIndex };
    }
    return { kind: "char", value: ch, rtlIndex: -1 };
  });
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/**
 * Mechanical auto-rickshaw fare odometer.
 * - Rolls digits vertically (320ms, 30ms right-to-left stagger) ONLY on change after mount.
 * - Keeps `~` prefix and `est.` suffix integrated so honesty labels never detach.
 * - Accessible: wrapper carries aria-label; rolling columns are aria-hidden.
 * - Respects prefers-reduced-motion and Settings → Reduce animations.
 */
export function FareMeter({
  text,
  estimated = false,
  estLabel = "est.",
  ariaLabel,
  className = "",
}: {
  /** Pre-formatted text, e.g. "₹2,196" or "₹199–538" or "2.8 kg". */
  text: string;
  estimated?: boolean;
  estLabel?: string;
  ariaLabel?: string;
  className?: string;
}) {
  const [animate, setAnimate] = useState(false);
  const prevRef = useRef(text);

  useEffect(() => {
    if (prevRef.current !== text) {
      prevRef.current = text;
      if (!lessMotion()) {
        // Schedule asynchronously so we never call setState synchronously in an effect.
        const raf = window.requestAnimationFrame(() => setAnimate(true));
        return () => window.cancelAnimationFrame(raf);
      }
    }
  }, [text]);

  const displayText = estimated && !text.startsWith("~") ? `~${text}` : text;
  const tokens = splitFareTokens(displayText);
  const label = ariaLabel ?? (estimated ? `${displayText}, estimated` : displayText);

  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`} aria-label={label}>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {tokens.map((tok, idx) =>
          tok.kind === "digit" ? (
            <span
              key={`d-${tokens.length - idx}`}
              className="relative inline-block h-[1.15em] overflow-hidden align-baseline"
              style={{ lineHeight: "1.15em" }}
            >
              <span
                className={`flex flex-col ${animate ? "sj-meter-col" : ""}`}
                style={{
                  transform: `translateY(-${Number(tok.value) * 10}%)`,
                  transitionDelay: animate ? `${Math.min(tok.rtlIndex, 5) * 30}ms` : "0ms",
                }}
              >
                {DIGITS.map((d) => (
                  <span key={d} className="block h-[1.15em] leading-[1.15em]">
                    {d}
                  </span>
                ))}
              </span>
            </span>
          ) : (
            <span key={`c-${idx}`} className="inline-block">
              {tok.value === " " ? "\u00a0" : tok.value}
            </span>
          ),
        )}
      </span>
      {estimated ? (
        <span aria-hidden="true" className="ml-1 text-[0.58em] font-semibold text-ink-soft">
          {estLabel}
        </span>
      ) : null}
    </span>
  );
}
