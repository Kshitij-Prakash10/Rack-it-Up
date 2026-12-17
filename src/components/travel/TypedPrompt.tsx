"use client";

import { useEffect, useState } from "react";
import { lessMotion } from "@/components/motion/lessMotion";

/** Types example requests one after another, so visitors see how to talk to the planner. */
export function TypedPrompt({ prompts, label }: { prompts: readonly string[]; label: string }) {
  const [text, setText] = useState(prompts[0] ?? "");

  useEffect(() => {
    if (lessMotion() || prompts.length === 0) return;
    let i = 0;
    let n = prompts[0].length;
    let deleting = true;
    let timer = 0;
    const step = () => {
      if (deleting) {
        n -= 2;
        if (n <= 0) {
          n = 0;
          deleting = false;
          i = (i + 1) % prompts.length;
          setText("");
          timer = window.setTimeout(step, 320);
        } else {
          setText(prompts[i].slice(0, n));
          timer = window.setTimeout(step, 18);
        }
        return;
      }
      n += 1;
      setText(prompts[i].slice(0, n));
      if (n >= prompts[i].length) {
        deleting = true;
        timer = window.setTimeout(step, 2200);
      } else timer = window.setTimeout(step, 42 + Math.random() * 40);
    };
    timer = window.setTimeout(step, 2400);
    return () => window.clearTimeout(timer);
  }, [prompts]);

  return (
    <div className="rounded-[18px] border-2 border-ink bg-card px-4 py-3 shadow-[5px_5px_0_0_var(--color-metro)]">
      <p className="text-xs font-bold text-ink-soft">{label}</p>
      <p className="mt-1 min-h-[1.6em] font-display text-lg font-extrabold leading-snug sm:text-xl">
        <span className="sr-only">{prompts[0]}</span>
        <span aria-hidden>
          “{text}
          <span className="sj-caret ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[3px] bg-metro" />”
        </span>
      </p>
    </div>
  );
}
