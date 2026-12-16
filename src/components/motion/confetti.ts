const COLORS = ["#ffc93c", "#6b2fa0", "#1e8a4c", "#e0569b", "#c2410c", "#3b82f6"];

/** Throw a short confetti burst from the centre of `host` (which must be position: relative). */
export function confetti(host: HTMLElement | null, pieces = 26) {
  if (!host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < pieces; i++) {
    const el = document.createElement("span");
    el.className = "sj-confetti";
    el.setAttribute("aria-hidden", "true");
    const angle = (Math.PI * 2 * i) / pieces + Math.random() * 0.4;
    const dist = 80 + Math.random() * 120;
    el.style.left = "50%";
    el.style.top = "45%";
    el.style.background = COLORS[i % COLORS.length];
    el.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    el.style.setProperty("--dy", `${Math.sin(angle) * dist + 60}px`);
    el.style.setProperty("--rot", `${Math.round(Math.random() * 720 - 360)}deg`);
    el.addEventListener("animationend", () => el.remove(), { once: true });
    host.appendChild(el);
  }
}
