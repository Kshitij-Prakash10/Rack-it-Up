import Link from "next/link";
import type { Messages } from "@/i18n/messages";

/** Sections shared by the front page (/) and the app home (/home). */

const STEP_STYLES = [
  { accent: "bg-auto text-on-auto", ring: "border-auto-deep/40" },
  { accent: "bg-metro text-white", ring: "border-metro/40" },
  { accent: "bg-night text-on-night", ring: "border-ink/30" },
  { accent: "bg-leaf text-white", ring: "border-leaf/40" },
] as const;

const MODULES = [
  { key: "plan", href: "/plan", dot: "bg-auto", topBar: "bg-auto", linkClass: "text-ink hover:text-metro" },
  { key: "move", href: "/move", dot: "bg-metro", topBar: "bg-metro", linkClass: "text-metro hover:text-ink" },
  { key: "match", href: "/match", dot: "bg-leaf", topBar: "bg-leaf", linkClass: "text-leaf hover:text-ink" },
] as const;

/** The four steps from a sentence to a split ride. */
export function HowItWorks({ t }: { t: Messages }) {
  const h = t.home;
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="sj-reveal scroll-mt-20">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">
            {h.howHeading}
          </p>
          <h2
            id="how-heading"
            className="font-display mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl"
          >
            {h.howTitle}
          </h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-ink-soft">
          {h.howBody}
        </p>
      </div>

      <div className="relative">
        <div
          aria-hidden
          className="pointer-events-none absolute left-10 right-10 top-7 hidden h-[3px] rounded-full bg-metro/20 lg:block"
        />

        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {h.steps.map((step, i) => (
            <li
              key={i}
              className={`relative flex flex-col rounded-[22px] border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-md ${STEP_STYLES[i % STEP_STYLES.length].ring}`}
            >
              <div className="mb-4 flex items-center justify-between">
                <span
                  className={`relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full font-display text-sm font-extrabold shadow-sm ${STEP_STYLES[i % STEP_STYLES.length].accent}`}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="rounded-full bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink-soft">
                  {step.tag}
                </span>
              </div>
              <h3 className="font-display text-lg font-extrabold leading-snug text-ink">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{step.brief}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-metro/20 bg-metro-soft/65 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-ink">
          <strong className="font-display font-extrabold text-metro">{h.inShortLabel}</strong>{" "}
          {h.inShort}
        </p>
        <Link
          href="/plan"
          className="inline-flex shrink-0 items-center justify-center rounded-full bg-night px-4 py-2 text-xs font-bold text-on-night transition-colors hover:bg-metro"
        >
          {h.trySample}
        </Link>
      </div>
    </section>
  );
}

/** Plan → Move → Match, one card each. */
export function Modules({ t }: { t: Messages }) {
  const h = t.home;
  return (
    <section aria-labelledby="modules-heading" className="sj-reveal">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">
          {h.modulesKicker}
        </p>
        <h2
          id="modules-heading"
          className="font-display mt-1 text-3xl font-extrabold tracking-tight text-ink"
        >
          {t.nav.plan} → {t.nav.move} → {t.nav.match}
        </h2>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {MODULES.map((m, i) => (
          <Link
            key={m.href}
            href={m.href}
            className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-line bg-card transition-all hover:-translate-y-0.5 hover:border-ink hover:shadow-[0_18px_40px_-24px_rgba(30,21,55,0.28)]"
          >
            <div aria-hidden className={`h-1.5 w-full ${m.topBar}`} />
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-soft">
                  <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${m.dot}`} />
                  {`0${i + 1} · ${t.nav[m.key]}`}
                </span>
                <span className="rounded-full bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-ink-soft">
                  {h.modules[m.key].stat}
                </span>
              </div>

              <h3 className="font-display mt-4 text-2xl font-extrabold text-ink">
                {t.nav[m.key]}
              </h3>
              <p className="mt-1.5 text-sm font-semibold leading-snug text-ink/90">
                {h.stops[m.key].line}
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">
                {h.stops[m.key].body}
              </p>

              <ul className="mt-4 space-y-1.5 border-t border-line pt-4 text-xs font-medium text-ink-soft">
                {h.modules[m.key].bullets.map((b) => (
                  <li key={b} className="flex items-center gap-2">
                    <span aria-hidden className="font-bold text-leaf">
                      ✓
                    </span>
                    {b}
                  </li>
                ))}
              </ul>

              <span
                className={`mt-5 inline-flex items-center gap-1.5 text-sm font-bold underline-offset-4 group-hover:underline ${m.linkClass}`}
              >
                {h.open(t.nav[m.key])} <span aria-hidden>→</span>
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Why the ranking can be trusted. */
export function Referee({ t }: { t: Messages }) {
  const h = t.home;
  return (
    <section className="sj-reveal grid gap-8 rounded-[28px] bg-night px-6 py-8 text-on-night sm:px-10 sm:py-10 lg:grid-cols-[1.1fr_1.1fr] lg:items-center">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-auto">
          {h.refereeKicker}
        </p>
        <h2 className="font-display mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">
          {h.refereeTitle}
        </h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-on-night/75">
          {h.refereeBody}{" "}
          <span className="rounded bg-auto px-1 text-on-auto">{t.common.est}</span>
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/move"
            className="rounded-full bg-auto px-5 py-2.5 text-sm font-bold text-on-auto transition-transform hover:scale-[1.02]"
          >
            {h.compareNow}
          </Link>
          <Link
            href="/match"
            className="rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-bold text-on-night transition-colors hover:bg-white/20"
          >
            {h.exploreMatch}
          </Link>
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        {h.pillars.map((pillar) => (
          <div
            key={pillar.title}
            className="rounded-2xl border border-white/12 bg-white/[0.06] p-4"
          >
            <p className="font-display text-base font-extrabold text-auto">{pillar.title}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-on-night/75">{pillar.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
