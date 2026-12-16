"use client";

import { useEffect } from "react";

const COLORS = ["var(--color-auto)", "var(--color-metro)", "var(--color-leaf)", "#e0569b"];
const TARGETS = "button, a, summary, [role='button'], [role='tab'], label:has(input)";

/** A small ring-and-dots burst wherever a control is clicked or tapped. Decorative, mounted once in the layout. */
export function ClickSpark() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onDown = (e: PointerEvent) => {
      if (reduce.matches || e.button !== 0) return;
      const target = e.target instanceof Element ? e.target.closest(TARGETS) : null;
      if (!target || target.closest("[data-no-spark]")) return;
      const spawn = (cls: string, style: Partial<CSSStyleDeclaration> & Record<string, string>) => {
        const el = document.createElement("span");
        el.className = cls;
        el.setAttribute("aria-hidden", "true");
        Object.assign(el.style, { left: `${e.clientX}px`, top: `${e.clientY}px` });
        for (const [k, v] of Object.entries(style)) el.style.setProperty(k, String(v));
        el.addEventListener("animationend", () => el.remove(), { once: true });
        document.body.appendChild(el);
      };
      spawn("sj-spark", {});
      for (let i = 0; i < 8; i++) {
        spawn("sj-spark-dot", { "--a": `${i * 45 + Math.round(Math.random() * 20)}deg`, background: COLORS[i % COLORS.length] });
      }
    };
    document.addEventListener("pointerdown", onDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);
  return null;
}
