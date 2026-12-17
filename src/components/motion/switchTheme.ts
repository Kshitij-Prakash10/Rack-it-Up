import { THEME_COLOR, type Theme } from "@/i18n/config";
import { lessMotion } from "./lessMotion";

export const THEME_EVENT = "sj-theme-change";

/**
 * Put a theme on the page (null = follow the device). Where the browser can, the new theme opens as a circle
 * from the control that was pressed; otherwise, or with reduced motion, it changes at once.
 */
export function switchTheme(theme: Theme | null, from?: Element | null) {
  const root = document.documentElement;
  const apply = () => {
    if (theme) root.dataset.theme = theme;
    else delete root.dataset.theme;
    // Keeps the phone's browser bar in step with the page.
    const shown = theme ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", THEME_COLOR[shown]));
    window.dispatchEvent(new Event(THEME_EVENT));
  };
  if (!from || lessMotion() || typeof document.startViewTransition !== "function") return apply();

  const box = from.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.dataset.switching = "";
  const change = document.startViewTransition(apply);
  change.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 520, easing: "cubic-bezier(0.4, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
      ),
    )
    .catch(() => {}); // skipped by the browser (e.g. a hidden tab): the theme is applied either way
  void change.finished.finally(() => delete root.dataset.switching);
}
