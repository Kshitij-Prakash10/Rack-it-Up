import Link from "next/link";
import type { Messages } from "@/i18n/messages";
import { HOME_EXAMPLES, planHref } from "./examples";

/** One-tap example trips: plain links to `/plan?q=…`, the same URL the prompt box opens. */
export function ExamplePrompts({ m }: { m: Messages["home"]["examples"] }) {
  return (
    <div className="mt-4">
      <p id="home-examples-heading" className="text-xs font-bold uppercase tracking-[0.12em] text-ink-soft">
        {m.heading}
      </p>
      <ul aria-labelledby="home-examples-heading" className="mt-2 flex flex-wrap gap-2">
        {HOME_EXAMPLES.map((ex) => {
          const label = m.items[ex.id];
          return (
            <li key={ex.id}>
              <Link
                href={planHref(ex.prompt)}
                aria-label={m.plan(label)}
                className="inline-flex min-h-9 items-center rounded-full border border-line bg-paper px-3 py-1.5 text-left text-xs font-semibold text-ink transition-colors hover:border-metro hover:text-metro"
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] leading-snug text-ink-soft">{m.note}</p>
    </div>
  );
}
