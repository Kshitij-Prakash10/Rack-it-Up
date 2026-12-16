"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { AtlasState } from "@/features/explore/atlas";
import { REGION_LABEL } from "@/features/explore/shared";
import { confetti } from "../motion/confetti";
import { REGION_EMOJI, regionColor, regionInk } from "./regionStyle";
import { lessMotion } from "../motion/lessMotion";

const SEGMENTS = 12;
const SLICE = 360 / SEGMENTS;
const R = 100;
/** Per-millisecond velocity decay: ~3 turns from a strong flick, settling in a few seconds. */
const DECAY = 0.999;

function evenPick(states: AtlasState[]): AtlasState[] {
  const step = states.length / SEGMENTS;
  return Array.from({ length: SEGMENTS }, (_, i) => states[Math.floor(i * step)]);
}

function randomPick(states: AtlasState[]): AtlasState[] {
  const a = [...states];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, SEGMENTS);
}

function slicePath(i: number): string {
  const a0 = ((i * SLICE - 90) * Math.PI) / 180;
  const a1 = (((i + 1) * SLICE - 90) * Math.PI) / 180;
  return `M0 0 L${R * Math.cos(a0)} ${R * Math.sin(a0)} A${R} ${R} 0 0 1 ${R * Math.cos(a1)} ${R * Math.sin(a1)} Z`;
}

/** Which slice sits under the pointer at 12 o'clock for a wheel turned `rot` degrees clockwise. */
export function sliceAtTop(rot: number): number {
  const a = (((360 - (rot % 360)) % 360) + 360) % 360;
  return Math.floor(a / SLICE) % SEGMENTS;
}

export function SpinWheel({ states, onOpenState }: { states: AtlasState[]; onOpenState: (id: string) => void }) {
  const [wheel, setWheel] = useState<AtlasState[]>(() => evenPick(states));
  const [result, setResult] = useState<AtlasState | null>(null);
  const [spinning, setSpinning] = useState(false);
  const rot = useRef(0);
  const vel = useRef(0);
  const raf = useRef(0);
  const g = useRef<SVGGElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const dragging = useRef<{ angle: number; t: number } | null>(null);

  const paint = () => {
    if (g.current) g.current.style.transform = `rotate(${rot.current}deg)`;
  };

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  function settle() {
    const winner = wheel[sliceAtTop(rot.current)];
    setSpinning(false);
    setResult(winner);
    confetti(host.current, 30);
  }

  function run(v0: number) {
    cancelAnimationFrame(raf.current);
    if (lessMotion()) {
      rot.current += 720 + Math.random() * 360;
      paint();
      settle();
      return;
    }
    vel.current = v0;
    setSpinning(true);
    setResult(null);
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;
      rot.current += vel.current * dt;
      vel.current *= Math.pow(DECAY, dt);
      paint();
      if (Math.abs(vel.current) > 0.012) raf.current = requestAnimationFrame(tick);
      else settle();
    };
    raf.current = requestAnimationFrame(tick);
  }

  function pointerAngle(e: PointerEvent): number {
    const box = svg.current!.getBoundingClientRect();
    return (Math.atan2(e.clientY - (box.top + box.height / 2), e.clientX - (box.left + box.width / 2)) * 180) / Math.PI;
  }

  function onDown(e: PointerEvent<SVGSVGElement>) {
    cancelAnimationFrame(raf.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = { angle: pointerAngle(e), t: performance.now() };
    vel.current = 0;
    setSpinning(true);
    setResult(null);
  }
  function onMove(e: PointerEvent<SVGSVGElement>) {
    const d = dragging.current;
    if (!d) return;
    const a = pointerAngle(e);
    let delta = a - d.angle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const now = performance.now();
    const dt = Math.max(1, now - d.t);
    rot.current += delta;
    // Smoothed angular velocity (deg/ms) for the release fling.
    vel.current = vel.current * 0.6 + (delta / dt) * 0.4;
    dragging.current = { angle: a, t: now };
    paint();
  }
  function onUp() {
    if (!dragging.current) return;
    dragging.current = null;
    const v = vel.current;
    // A gentle release still spins a little so every drag ends on a pick.
    run(Math.abs(v) < 0.25 ? (v < 0 ? -0.6 : 0.6) : Math.max(-2.2, Math.min(2.2, v)));
  }

  return (
    <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,440px)_1fr]">
      <div ref={host} className="relative mx-auto w-full max-w-[420px]">
        {/* Pointer */}
        <div aria-hidden className="absolute left-1/2 top-[-6px] z-10 -translate-x-1/2">
          <div className="h-0 w-0 border-x-[14px] border-t-[26px] border-x-transparent border-t-ink drop-shadow" />
        </div>
        <svg
          ref={svg}
          viewBox="-110 -110 220 220"
          className="drag-surface w-full cursor-grab touch-none active:cursor-grabbing"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          role="img"
          aria-label={`Spin wheel with ${wheel.map((s) => s.name).join(", ")}. Drag it or press Spin.`}
        >
          <circle r="108" fill="var(--color-ink)" />
          <g ref={g} style={{ transformOrigin: "0 0" }}>
            {wheel.map((s, i) => {
              const mid = i * SLICE + SLICE / 2;
              return (
                <g key={s.id}>
                  <path d={slicePath(i)} style={{ fill: regionColor(s.region) }} stroke="var(--color-card)" strokeWidth="1.5" />
                  <text transform={`rotate(${mid}) translate(0 -72)`} textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="800" style={{ fill: regionInk(s.region) }} className="font-display">
                    {s.code}
                  </text>
                  <g transform={`rotate(${mid}) translate(0 -42)`}>
                    <text textAnchor="middle" dominantBaseline="central" fontSize="11">
                      {REGION_EMOJI[s.region]}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
          <circle r="20" fill="var(--color-card)" stroke="var(--color-ink)" strokeWidth="3" />
          <text textAnchor="middle" dominantBaseline="central" fontSize="16" aria-hidden>
            🇮🇳
          </text>
        </svg>
        <div className="mt-5 flex justify-center gap-2">
          <button
            type="button"
            disabled={spinning}
            onClick={() => run(1 + Math.random() * 0.9)}
            className="press rounded-full border-2 border-ink bg-auto px-6 py-3 font-display text-lg font-extrabold text-on-auto shadow-[4px_4px_0_0_var(--color-ink)] disabled:opacity-60"
          >
            {spinning ? "Spinning…" : "🎡 Spin India"}
          </button>
          <button
            type="button"
            disabled={spinning}
            onClick={() => {
              setWheel(randomPick(states));
              setResult(null);
            }}
            className="press rounded-full border-2 border-ink bg-card px-4 py-3 text-sm font-bold shadow-[4px_4px_0_0_var(--color-ink)] disabled:opacity-60"
          >
            New wheel
          </button>
        </div>
      </div>

      <div aria-live="polite" className="min-h-[240px]">
        {result ? (
          <div key={result.id} className="sj-pop overflow-hidden rounded-[24px] border-2 border-ink bg-card shadow-[6px_6px_0_0_var(--color-auto)]">
            <div className="p-5" style={{ background: regionColor(result.region), color: regionInk(result.region) }}>
              <p className="text-xs font-bold uppercase tracking-[0.14em] opacity-85">The wheel says… {REGION_EMOJI[result.region]} {REGION_LABEL[result.region]}</p>
              <p className="font-display text-4xl font-extrabold leading-tight">{result.name}</p>
            </div>
            <div className="space-y-3 p-5">
              <p className="font-semibold">{result.tagline}</p>
              <p className="text-sm text-ink-soft">
                Start with {result.cities[0].name} — {result.cities[0].blurb.charAt(0).toLowerCase() + result.cities[0].blurb.slice(1)}. Best time: {result.bestTime}.
              </p>
              <button type="button" onClick={() => onOpenState(result.id)} className="press rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-paper">
                Open {result.name} in the atlas →
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <h3 className="font-display text-2xl font-extrabold">Can&apos;t decide? Let India pick.</h3>
            <p className="max-w-prose text-ink-soft">
              Grab the wheel and fling it — it keeps your drag&apos;s speed and slows with friction — or tap <strong>Spin India</strong>. Wherever the pointer lands is your next trip idea. “New wheel” loads 12 different states.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
