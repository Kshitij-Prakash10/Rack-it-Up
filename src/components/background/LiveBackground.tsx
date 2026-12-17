"use client";

import { useEffect, useRef } from "react";
import { lessMotion, MOTION_EVENT } from "../motion/lessMotion";
import { THEME_EVENT } from "../motion/switchTheme";
import { buildNetwork, lineLength, pointAt, type LineColor, type Network, type Pt } from "./network";

const REACH = 230; // how far the light around the pointer carries, in px
const RIPPLE_MS = 1100;
const COLUMN = 1060; // width of the page content; lines stay faint behind it so text reads cleanly
const IDLE_FRAME_MS = 33; // ~30 fps while nobody is pointing at anything

type Palette = Record<LineColor | "street" | "glow" | "paper", string> & { dark: boolean };

/** Theme colours are #rrggbb tokens, so alpha can be added as two more hex digits. */
const fade = (hex: string, a: number) => hex + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, "0");

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(`--sj-${name}`).trim();
  const dark = css.colorScheme === "dark";
  // By day the streets are drawn in purple ink; at night the pointer is a street lamp.
  return { metro: v("metro"), auto: v("auto"), leaf: v("leaf"), bus: v("bus"), paper: v("paper"), street: dark ? v("auto") : v("metro"), glow: dark ? v("auto") : v("metro"), dark };
}

function trace(points: Pt[]): Path2D {
  const path = new Path2D();
  path.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i++) path.arcTo(points[i].x, points[i].y, points[i + 1].x, points[i + 1].y, 40);
  const end = points[points.length - 1];
  path.lineTo(end.x, end.y);
  return path;
}

/**
 * A transit map behind every page. Streets light up around the mouse or finger, a tap sends out a ripple,
 * and coaches run along the lines. With reduced motion it is a still picture that ignores the pointer.
 */
export function LiveBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let net: Network;
    let streets: Path2D;
    let paths: Path2D[] = [];
    let colors = readPalette();
    let still = lessMotion();
    let frame = 0;
    let last = 0;
    const light = { x: 0, y: 0, tx: 0, ty: 0, power: 0, on: false };
    let ripples: Array<Pt & { t: number }> = [];

    /** How strongly resting lines show at x: full in the side margins, faint behind the content. */
    const strength = (x: number) => {
      const outside = Math.abs(x - w / 2) - COLUMN / 2;
      return 0.35 + 0.65 * Math.max(0, Math.min(1, outside / 60));
    };
    const resting = (color: string, a: number) => {
      const left = (w - COLUMN) / 2;
      if (left < 80) return fade(color, a * 0.35);
      const g = ctx.createLinearGradient(0, 0, w, 0);
      for (const x of [0, left - 60, left, w - left, w - left + 60, w]) g.addColorStop(x / w, fade(color, a * strength(x)));
      return g;
    };
    /** Draw only inside the square around a point; most of the map is outside it. */
    const around = (x: number, y: number, radius: number, paint: () => void) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - radius, y - radius, radius * 2, radius * 2);
      ctx.clip();
      paint();
      ctx.restore();
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      const { dark } = colors;

      ctx.lineWidth = 1;
      ctx.strokeStyle = fade(colors.street, dark ? 0.045 : 0.06);
      ctx.stroke(streets);

      if (light.power > 0.01) {
        const spot = (color: string, a: number) => {
          const g = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, REACH);
          g.addColorStop(0, fade(color, a * light.power));
          g.addColorStop(1, fade(color, 0));
          return g;
        };
        ctx.fillStyle = spot(colors.glow, dark ? 0.13 : 0.12);
        ctx.fillRect(light.x - REACH, light.y - REACH, REACH * 2, REACH * 2);
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = spot(colors.street, dark ? 0.5 : 0.42);
        around(light.x, light.y, REACH, () => ctx.stroke(streets));
      }

      for (const r of ripples) {
        const k = (now - r.t) / RIPPLE_MS;
        const radius = 30 + k * 420;
        const g = ctx.createRadialGradient(r.x, r.y, Math.max(0, radius - 90), r.x, r.y, radius);
        g.addColorStop(0, fade(colors.auto, 0));
        g.addColorStop(0.75, fade(dark ? colors.auto : colors.metro, 0.6 * (1 - k)));
        g.addColorStop(1, fade(colors.auto, 0));
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = g;
        around(r.x, r.y, radius, () => ctx.stroke(streets));
      }

      net.lines.forEach((line, i) => {
        const color = colors[line.color];
        ctx.lineWidth = 4;
        ctx.strokeStyle = resting(color, dark ? 0.24 : 0.22);
        ctx.stroke(paths[i]);
        if (light.power > 0.01) {
          const g = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, REACH * 1.3);
          g.addColorStop(0, fade(color, 0.75 * light.power));
          g.addColorStop(1, fade(color, 0));
          ctx.strokeStyle = g;
          around(light.x, light.y, REACH * 1.3, () => ctx.stroke(paths[i]));
        }
        for (const s of line.stations) {
          const near = light.power * Math.max(0, 1 - Math.hypot(s.x - light.x, s.y - light.y) / REACH);
          ctx.beginPath();
          ctx.arc(s.x, s.y, 5 + near * 5, 0, Math.PI * 2);
          ctx.fillStyle = colors.paper;
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = fade(color, 0.34 * strength(s.x) + near * 0.6);
          ctx.stroke();
        }
        // One coach per line, spread out, at a steady 34 px a second. Standing still under reduced motion.
        const total = lineLength(line.points);
        const at = pointAt(line.points, ((still ? 0 : now * 0.034) + total * (0.2 + i * 0.22)) % total);
        ctx.save();
        ctx.translate(at.x, at.y);
        ctx.rotate(at.angle);
        ctx.beginPath();
        ctx.roundRect(-13, -4.5, 26, 9, 4.5);
        ctx.fillStyle = fade(color, (dark ? 0.85 : 0.7) * strength(at.x));
        ctx.fill();
        ctx.restore();
      });
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const busy = light.power > 0.01 || light.on || ripples.length > 0;
      if (!busy && now - last < IDLE_FRAME_MS) return;
      const dt = Math.min(50, now - last) / 16.7;
      last = now;
      light.x += (light.tx - light.x) * Math.min(1, 0.16 * dt);
      light.y += (light.ty - light.y) * Math.min(1, 0.16 * dt);
      light.power += ((light.on ? 1 : 0) - light.power) * Math.min(1, 0.09 * dt);
      ripples = ripples.filter((r) => now - r.t < RIPPLE_MS);
      draw(now);
    };

    const start = () => {
      cancelAnimationFrame(frame);
      still = lessMotion();
      if (still) {
        light.on = false;
        light.power = 0;
        ripples = [];
        draw(0);
      } else frame = requestAnimationFrame(tick);
    };

    const resize = () => {
      // The canvas is h-lvh, so a phone's address bar sliding away doesn't redraw the map.
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === w && height === h) return;
      w = width;
      h = height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      net = buildNetwork(w, h);
      streets = new Path2D();
      for (const [a, b] of net.streets) {
        streets.moveTo(a.x, a.y);
        streets.lineTo(b.x, b.y);
      }
      paths = net.lines.map((l) => trace(l.points));
      draw(still ? 0 : performance.now());
    };

    const recolor = () => {
      colors = readPalette();
      draw(still ? 0 : performance.now());
    };

    const moveTo = (x: number, y: number) => {
      if (still) return;
      if (light.power < 0.02) {
        light.x = x;
        light.y = y;
      }
      light.tx = x;
      light.ty = y;
      light.on = true;
    };
    const off = () => {
      light.on = false;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return; // touch is followed below, so it keeps working while the page scrolls
      moveTo(e.clientX, e.clientY);
      // Cards under the mouse get a soft highlight (.bg-card.border in globals.css).
      for (let el = (e.target as Element | null)?.closest<HTMLElement>(".bg-card.border"); el; el = el.parentElement?.closest<HTMLElement>(".bg-card.border")) {
        const box = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${Math.round(e.clientX - box.left)}px`);
        el.style.setProperty("--my", `${Math.round(e.clientY - box.top)}px`);
      }
    };
    const onTouch = (e: TouchEvent) => moveTo(e.touches[0].clientX, e.touches[0].clientY);
    const onDown = (e: PointerEvent) => {
      if (!still) ripples = [...ripples.slice(-3), { x: e.clientX, y: e.clientY, t: performance.now() }];
    };

    const deviceDark = window.matchMedia("(prefers-color-scheme: dark)");
    const deviceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new ResizeObserver(resize);
    const listeners = new AbortController();
    const opts = { passive: true, signal: listeners.signal };
    resize();
    start();
    observer.observe(canvas);
    window.addEventListener("pointermove", onMove, opts);
    window.addEventListener("pointerdown", onDown, opts);
    window.addEventListener("touchstart", onTouch, opts);
    window.addEventListener("touchmove", onTouch, opts);
    window.addEventListener("touchend", off, opts);
    window.addEventListener("touchcancel", off, opts);
    document.documentElement.addEventListener("pointerleave", off, opts);
    window.addEventListener(THEME_EVENT, recolor, opts);
    window.addEventListener(MOTION_EVENT, start, opts);
    deviceDark.addEventListener("change", recolor, opts);
    deviceMotion.addEventListener("change", start, opts);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      listeners.abort();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed left-0 top-0 -z-10 h-lvh w-full print:hidden" />;
}
