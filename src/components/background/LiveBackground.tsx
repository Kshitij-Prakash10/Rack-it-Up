"use client";

import { usePathname } from "next/navigation";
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
  // By day the streets are drawn in violet ink; at night the pointer is a soft street lamp.
  return { metro: v("metro"), auto: v("auto"), leaf: v("leaf"), bus: v("bus"), paper: v("paper"), street: dark ? v("teal") : v("metro"), glow: dark ? v("metro") : v("metro"), dark };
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
 * A subtle transit map behind pages. Pauses automatically when the tab is hidden or
 * reduced motion is enabled, and stays quieter on working screens.
 */
export function LiveBackground() {
  const ref = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();
  const quiet = pathname !== "/" && pathname !== "/home";
  const quietRef = useRef(quiet);
  useEffect(() => {
    quietRef.current = quiet;
  }, [quiet]);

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
    let dpr = 1;

    let segments: Array<[Pt, Pt]> = [];

    /** How strongly resting lines show at x: full in the side margins, faint behind the content. */
    const strength = (x: number) => {
      const outside = Math.abs(x - w / 2) - COLUMN / 2;
      return 0.22 + 0.78 * Math.max(0, Math.min(1, outside / 60));
    };
    const resting = (color: string, a: number, on: CanvasRenderingContext2D = ctx) => {
      const left = (w - COLUMN) / 2;
      if (left < 80) return fade(color, a * 0.22);
      const g = on.createLinearGradient(0, 0, w, 0);
      for (const x of [0, left - 60, left, w - left, w - left + 60, w]) g.addColorStop(x / w, fade(color, a * strength(x)));
      return g;
    };
    /** The streets that pass through a box (plus a little margin for anti-aliasing). */
    const streetsIn = (b: { x0: number; y0: number; x1: number; y1: number }) => {
      const path = new Path2D();
      for (const [a, c] of segments) {
        if (Math.max(a.x, c.x) < b.x0 - 2 || Math.min(a.x, c.x) > b.x1 + 2 || Math.max(a.y, c.y) < b.y0 - 2 || Math.min(a.y, c.y) > b.y1 + 2) continue;
        path.moveTo(a.x, a.y);
        path.lineTo(c.x, c.y);
      }
      return path;
    };

    type Box = { x0: number; y0: number; x1: number; y1: number };
    type Coach = Pt & { angle: number };
    const around = (x: number, y: number, r: number): Box => ({ x0: x - r, y0: y - r, x1: x + r, y1: y + r });
    // Only what changed is repainted: the light, ripples and coaches, now and where they were last frame.
    let previous: Box[] = [];
    let full = true;

    /** One coach per line, spread out, at a steady 34 px a second. Standing still under reduced motion. */
    const coachesAt = (now: number): Coach[] =>
      net.lines.map((line, i) => {
        const total = lineLength(line.points);
        return pointAt(line.points, ((still ? 0 : now * 0.034) + total * (0.2 + i * 0.22)) % total);
      });

    /** Repaint one box of the canvas from the rest layers plus whatever moves inside it. */
    const paint = (b: Box, now: number, coaches: Coach[]) => {
      // Work on whole device pixels so copied layer pixels line up exactly with their neighbours.
      const X0 = Math.max(0, Math.floor(b.x0 * dpr));
      const Y0 = Math.max(0, Math.floor(b.y0 * dpr));
      const X1 = Math.min(canvas.width, Math.ceil(b.x1 * dpr));
      const Y1 = Math.min(canvas.height, Math.ceil(b.y1 * dpr));
      if (X1 <= X0 || Y1 <= Y0) return;
      const [x0, y0, x1, y1] = [X0 / dpr, Y0 / dpr, X1 / dpr, Y1 / dpr];
      const inside = (x: number, y: number, pad: number) => x > x0 - pad && x < x1 + pad && y > y0 - pad && y < y1 + pad;
      const { dark } = colors;
      const lit = light.power > 0.01;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      ctx.rect(X0, Y0, X1 - X0, Y1 - Y0);
      ctx.clip();
      ctx.clearRect(X0, Y0, X1 - X0, Y1 - Y0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = "round";
      const local = streetsIn({ x0, y0, x1, y1 });
      ctx.lineWidth = 1;
      ctx.strokeStyle = fade(colors.street, dark ? 0.045 : 0.06);
      ctx.stroke(local);

      if (lit && inside(light.x, light.y, REACH * 1.3)) {
        const g = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, REACH);
        g.addColorStop(0, fade(colors.glow, (dark ? 0.13 : 0.12) * light.power));
        g.addColorStop(1, fade(colors.glow, 0));
        ctx.fillStyle = g;
        ctx.fillRect(light.x - REACH, light.y - REACH, REACH * 2, REACH * 2);
        const spot = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, REACH);
        spot.addColorStop(0, fade(colors.street, (dark ? 0.5 : 0.42) * light.power));
        spot.addColorStop(1, fade(colors.street, 0));
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = spot;
        ctx.stroke(local);
      }

      for (const r of ripples) {
        const k = (now - r.t) / RIPPLE_MS;
        const radius = 30 + k * 420;
        if (!inside(r.x, r.y, radius)) continue;
        const g = ctx.createRadialGradient(r.x, r.y, Math.max(0, radius - 90), r.x, r.y, radius);
        g.addColorStop(0, fade(colors.auto, 0));
        g.addColorStop(0.75, fade(dark ? colors.auto : colors.metro, 0.6 * (1 - k)));
        g.addColorStop(1, fade(colors.auto, 0));
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = g;
        ctx.stroke(local);
      }

      net.lines.forEach((line, i) => {
        const color = colors[line.color];
        ctx.lineWidth = 4;
        ctx.strokeStyle = resting(color, dark ? 0.24 : 0.22);
        ctx.stroke(paths[i]);
        if (lit && inside(light.x, light.y, REACH * 1.3)) {
          const g = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, REACH * 1.3);
          g.addColorStop(0, fade(color, 0.75 * light.power));
          g.addColorStop(1, fade(color, 0));
          ctx.lineWidth = 4;
          ctx.strokeStyle = g;
          ctx.stroke(paths[i]);
        }
        for (const s of line.stations) {
          if (!inside(s.x, s.y, 14)) continue;
          const near = light.power * Math.max(0, 1 - Math.hypot(s.x - light.x, s.y - light.y) / REACH);
          ctx.beginPath();
          ctx.arc(s.x, s.y, 5 + near * 5, 0, Math.PI * 2);
          ctx.fillStyle = colors.paper;
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = fade(color, 0.34 * strength(s.x) + near * 0.6);
          ctx.stroke();
        }
        const at = coaches[i];
        if (!inside(at.x, at.y, 16)) return;
        ctx.save();
        ctx.translate(at.x, at.y);
        ctx.rotate(at.angle);
        ctx.beginPath();
        ctx.roundRect(-13, -4.5, 26, 9, 4.5);
        ctx.fillStyle = fade(color, (dark ? 0.85 : 0.7) * strength(at.x));
        ctx.fill();
        ctx.restore();
      });
      ctx.restore();
    };

    /** Join overlapping boxes, so a frame never paints the same area twice. */
    const merge = (list: Box[]) => {
      const out = [...list];
      for (let changed = true; changed; ) {
        changed = false;
        for (let i = 0; i < out.length && !changed; i++)
          for (let j = i + 1; j < out.length; j++) {
            const a = out[i];
            const b = out[j];
            if (a.x0 > b.x1 || b.x0 > a.x1 || a.y0 > b.y1 || b.y0 > a.y1) continue;
            out[i] = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) };
            out.splice(j, 1);
            changed = true;
            break;
          }
      }
      return out;
    };

    const draw = (now: number) => {
      const coaches = coachesAt(now);
      const boxes = coaches.map((c) => around(c.x, c.y, 18));
      if (light.power > 0.01) boxes.push(around(light.x, light.y, REACH * 1.3 + 12));
      for (const r of ripples) boxes.push(around(r.x, r.y, 30 + ((now - r.t) / RIPPLE_MS) * 420 + 4));
      const regions = full ? [{ x0: 0, y0: 0, x1: w, y1: h }] : merge([...previous, ...boxes]);
      full = false;
      for (const b of regions) paint(b, now, coaches);
      previous = boxes;
    };

    const tick = (now: number) => {
      if (document.hidden) {
        frame = 0;
        return;
      }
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
      frame = 0;
      still = lessMotion();
      if (still) {
        light.on = false;
        light.power = 0;
        ripples = [];
        full = true;
        draw(0);
      } else if (!document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (!still && !frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const resize = () => {
      // The canvas is h-lvh, so a phone's address bar sliding away doesn't redraw the map.
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === w && height === h) return;
      w = width;
      h = height;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      net = buildNetwork(w, h);
      streets = new Path2D();
      segments = net.streets;
      for (const [a, b] of net.streets) {
        streets.moveTo(a.x, a.y);
        streets.lineTo(b.x, b.y);
      }
      paths = net.lines.map((l) => trace(l.points));
      full = true;
      draw(still ? 0 : performance.now());
    };

    const recolor = () => {
      colors = readPalette();
      full = true;
      draw(still ? 0 : performance.now());
    };

    const moveTo = (x: number, y: number) => {
      if (still || quietRef.current) return;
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
    let hover: { target: Element | null; x: number; y: number } | null = null;
    let hoverFrame = 0;
    const highlight = () => {
      hoverFrame = 0;
      if (!hover) return;
      const { target, x, y } = hover;
      for (let el = target?.closest<HTMLElement>(".bg-card.border"); el; el = el.parentElement?.closest<HTMLElement>(".bg-card.border")) {
        const box = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${Math.round(x - box.left)}px`);
        el.style.setProperty("--my", `${Math.round(y - box.top)}px`);
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return; // touch is followed below, so it keeps working while the page scrolls
      moveTo(e.clientX, e.clientY);
      // Cards under the mouse get a soft highlight (.bg-card.border in globals.css), updated at most once a frame.
      hover = { target: e.target as Element | null, x: e.clientX, y: e.clientY };
      if (!hoverFrame) hoverFrame = requestAnimationFrame(highlight);
    };
    const onTouch = (e: TouchEvent) => moveTo(e.touches[0].clientX, e.touches[0].clientY);
    const onDown = (e: PointerEvent) => {
      if (!still && !quietRef.current) ripples = [...ripples.slice(-2), { x: e.clientX, y: e.clientY, t: performance.now() }];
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
    document.addEventListener("visibilitychange", onVisibility, opts);
    window.addEventListener(THEME_EVENT, recolor, opts);
    window.addEventListener(MOTION_EVENT, start, opts);
    deviceDark.addEventListener("change", recolor, opts);
    deviceMotion.addEventListener("change", start, opts);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(hoverFrame);
      observer.disconnect();
      listeners.abort();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={`pointer-events-none fixed left-0 top-0 -z-10 h-lvh w-full transition-opacity duration-300 print:hidden ${quiet ? "opacity-40" : "opacity-85"}`}
    />
  );
}
