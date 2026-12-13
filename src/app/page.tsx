import Link from "next/link";
import { LandingPrompt } from "@/components/LandingPrompt";
import { getMessages } from "@/i18n/server";

const STOPS = [
  { key: "plan", dot: "bg-auto" },
  { key: "move", dot: "bg-metro" },
  { key: "match", dot: "bg-leaf" },
] as const;

export default async function Home() {
  const { t } = await getMessages();
  const h = t.home;
  return (
    <div className="space-y-14">
      <section className="pt-2 sm:pt-6">
        <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-sm text-ink-soft">
          <span aria-hidden className="h-2 w-2 rounded-full bg-leaf" />
          {h.badge}
        </p>
        <h1 className="max-w-3xl text-[clamp(2.6rem,9vw,5.2rem)] font-extrabold leading-[0.95]">{h.title}</h1>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-soft">{h.lede}</p>
        <div className="mt-7 max-w-3xl">
          <LandingPrompt />
        </div>
      </section>

      <section aria-labelledby="how-heading">
        <h2 id="how-heading" className="sr-only">
          {h.howHeading}
        </h2>
        <div className="relative">
          <div aria-hidden className="absolute bottom-8 left-[22px] top-8 w-[3px] rounded bg-metro/25 md:bottom-auto md:left-8 md:right-8 md:top-[30px] md:h-[3px] md:w-auto" />
          <ol className="relative grid gap-4 md:grid-cols-3">
          {STOPS.map((s) => (
            <li key={s.key} className="relative">
              <Link
                href={`/${s.key}`}
                className="group flex h-full gap-4 rounded-[20px] border border-line bg-card p-4 transition-colors hover:border-ink md:flex-col md:gap-3 md:p-5"
              >
                <span aria-hidden className={`relative z-10 mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border-[3px] border-ink ${s.dot}`} />
                <span className="block">
                  <span className="font-display block text-2xl font-extrabold">{t.nav[s.key]}</span>
                  <span className="mt-1 block font-semibold leading-snug">{h.stops[s.key].line}</span>
                  <span className="mt-2 block text-sm leading-relaxed text-ink-soft">{h.stops[s.key].body}</span>
                  <span className="mt-3 inline-block text-sm font-semibold text-metro underline-offset-4 group-hover:underline">{h.open(t.nav[s.key])}</span>
                </span>
              </Link>
            </li>
          ))}
          </ol>
        </div>
      </section>

      <section className="grid gap-6 rounded-[24px] bg-night px-5 py-7 text-on-night sm:grid-cols-[1.2fr_1fr] sm:px-8">
        <div>
          <h2 className="text-2xl font-extrabold sm:text-3xl">{h.refereeTitle}</h2>
          <p className="mt-3 max-w-md leading-relaxed text-on-night/75">
            {h.refereeBody} <span className="rounded bg-auto px-1 text-on-auto">{t.common.est}</span>
          </p>
        </div>
        <ul className="space-y-2 self-center text-[15px]">
          {h.points.map((p) => (
            <li key={p} className="flex gap-2"><span aria-hidden className="text-auto">●</span>{p}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
