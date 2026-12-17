import type { Messages } from "@/i18n/messages";

/** Free?, live traffic?, where fares come from, languages, is splitting real. The other answers describe features this build doesn't have. */
const SHOWN = [0, 3, 4, 5, 6];

export function Faq({ t }: { t: Messages }) {
  const L = t.landing;
  return (
    <section aria-labelledby="faq-heading" className="sj-reveal grid gap-6 lg:grid-cols-[0.7fr_1.3fr]">
      <h2 id="faq-heading" className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{L.faqTitle}</h2>
      <div className="space-y-3">
        {SHOWN.map((i) => (
          <details key={i} className="group rounded-[20px] border border-line bg-card px-5 open:border-metro/50">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-display text-lg font-extrabold [&::-webkit-details-marker]:hidden">
              {L.faq[i].q}
              <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-metro-soft text-xl leading-none text-metro transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="pb-5 leading-relaxed text-ink-soft">{L.faq[i].a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
