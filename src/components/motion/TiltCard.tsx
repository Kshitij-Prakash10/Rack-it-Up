"use client";

import { useRef, type ComponentProps, type PointerEvent } from "react";
import { lessMotion } from "./lessMotion";

/** Wraps content in a card that subtly tilts toward the pointer (mouse/pen only) with a soft glare. */
export function TiltCard({ className = "", max = 4, children, ...rest }: ComponentProps<"div"> & { max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const set = (rx: number, ry: number, mx = 50, my = 50) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", `${rx}deg`);
    el.style.setProperty("--ry", `${ry}deg`);
    el.style.setProperty("--mx", `${mx}%`);
    el.style.setProperty("--my", `${my}%`);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || lessMotion()) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    set((0.5 - py) * max * 2, (px - 0.5) * max * 2, px * 100, py * 100);
  };
  return (
    <div ref={ref} onPointerMove={onMove} onPointerLeave={() => set(0, 0)} className={`tilt relative ${className}`} {...rest}>
      {children}
      <span aria-hidden className="tilt-glare pointer-events-none absolute inset-0 rounded-[inherit]" />
    </div>
  );
}
