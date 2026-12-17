/** Motion cookie set from Settings ("Reduce animations"); mirrored on <html data-motion="reduce">. */
export const MOTION_COOKIE = "sj-motion";
/** Fired on window when that setting changes. */
export const MOTION_EVENT = "sj-motion-change";

/** True when the device asks for less motion or the user turned animations down in Settings. */
export function lessMotion(): boolean {
  if (typeof window === "undefined") return false;
  return document.documentElement.dataset.motion === "reduce" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
