import type { Messages } from "@/i18n/messages";
import { cityNames, type Coverage } from "./coverage";

/** Honest coverage: every number is counted from the bundled seed (see `coverage.ts`). */
export function CoverageSection({ t, coverage }: { t: Messages; coverage: Coverage }) {
  const m = t.home.coverage;
  const cards = [
    { key: "plan", name: t.nav.plan, count: coverage.plan.length, body: m.planBody, dot: "bg-auto", demo: false },
    { key: "move", name: t.nav.move, count: coverage.move.length, body: m.moveBody, dot: "bg-metro", demo: false },
    {
      key: "match",
      name: t.nav.match,
      count: coverage.match.length,
      body: m.matchBody(cityNames(coverage.match).join(", ")),
      dot: "bg-leaf",
      demo: true,
    },
  ] as const;
  const both = coverage.plan.filter((c) => coverage.move.includes(c));

  return (
    <section aria-labelledby="coverage-heading" className="rounded-[24px] border border-line bg-card p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">{m.kicker}</p>
      <h2 id="coverage-heading" className="font-display mt-1 text-3xl font-extrabold tracking-tight text-ink">
        {m.title}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">{m.body}</p>

      <ul className="mt-6 grid gap-4 md:grid-cols-3">
        {cards.map((c) => (
          <li key={c.key} className="flex flex-col rounded-2xl border border-line bg-paper p-5">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-soft">
              <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />
              {c.name}
            </span>
            <p className="font-display mt-2 text-3xl font-extrabold text-ink">{m.cities(c.count)}</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{c.body}</p>
            {c.demo ? (
              <span className="mt-3 self-start rounded-full bg-auto px-2.5 py-0.5 text-[11px] font-bold text-on-auto">
                {m.demo}
              </span>
            ) : null}
          </li>
        ))}
      </ul>

      <div className="mt-6 border-t border-line pt-5">
        <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm font-semibold text-ink">
          <span id="coverage-cities">{m.listLabel}</span>
          <span className="text-xs font-medium text-ink-soft">{m.counts(coverage.landmarks, coverage.places)}</span>
        </p>
        <ul aria-labelledby="coverage-cities" className="mt-3 flex flex-wrap gap-1.5">
          {cityNames(both).map((name) => (
            <li key={name} className="rounded-full border border-line bg-paper px-2.5 py-1 text-xs font-medium text-ink-soft">
              {name}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-ink-soft">{m.limits}</p>
      </div>
    </section>
  );
}
