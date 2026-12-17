import type { Mode } from "@/lib/schemas";

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** ₹ with Indian digit grouping, e.g. ₹1,25,000 */
export function formatInr(n: number): string {
  return `₹${inr.format(Math.round(n))}`;
}

export function formatInrRange(min: number, max: number): string {
  if (Math.round(min) === Math.round(max)) return formatInr(min);
  return `₹${inr.format(Math.round(min))}–${inr.format(Math.round(max))}`;
}

export function formatCo2(g: number): string {
  if (Math.abs(g) < 1000) return `${Math.round(g)} g`;
  return `${(g / 1000).toFixed(1)} kg`;
}

export function formatMinutes(min: number): string {
  const m = Math.round(min);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h} h` : `${h} h ${r} min`;
}

export function formatMeters(m: number): string {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

/** `color`/`text` may be CSS variables (theme-aware); `stroke` is always a literal hex for SVG attributes and map lines. */
export const MODE_META: Record<Mode, { label: string; emoji: string; color: string; text: string; stroke: string }> = {
  walk: { label: "Walk", emoji: "🚶", color: "#807a94", text: "#ffffff", stroke: "#807a94" },
  metro: { label: "Metro", emoji: "🚇", color: "#5b2cc9", text: "#ffffff", stroke: "#5b2cc9" },
  bus: { label: "Bus", emoji: "🚌", color: "#c84b18", text: "#ffffff", stroke: "#c84b18" },
  auto: { label: "Auto", emoji: "🛺", color: "#ffc837", text: "#17122b", stroke: "#ffc837" },
  cab: { label: "Cab", emoji: "🚕", color: "var(--sj-cab)", text: "var(--sj-on-cab)", stroke: "#17122b" },
};

export const SLOT_LABEL: Record<string, string> = {
  early_morning: "Early morning",
  morning_peak: "Morning",
  midday: "Afternoon",
  evening_peak: "Evening",
  night: "Night",
  late_night: "Late night",
};

/** "blr_airport" → "Blr Airport" (used only until landmark names load) */
export function prettifyId(id: string): string {
  return id
    .split(/[_-]/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function isHHMM(v: string | undefined | null): v is string {
  return !!v && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

export function firstParam(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}
