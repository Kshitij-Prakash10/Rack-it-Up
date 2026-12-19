import type { Metadata } from "next";
import Link from "next/link";
import { getMessages } from "@/i18n/server";
import { City } from "@/lib/schemas";
import { getLandmarks, getTariffs, hasTariffs } from "@/lib/seed/load";
import { EVAL_FIELDS, runParseEval } from "@/features/planner/parseEval";
import { Card, buttonClass } from "@/components/ui";
import { TRUST_COPY } from "@/components/trust/copy";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getMessages();
  const c = TRUST_COPY[locale];
  return { title: c.title, description: c.lede };
}

const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 1000) / 10}%` : "—");
const show = (v: unknown) => (v === null || v === undefined ? "—" : typeof v === "string" ? v : JSON.stringify(v));

/** What code decides, what AI does, how well the parser scores, and what happens when something fails. */
export default async function TrustPage() {
  const { locale } = await getMessages();
  const c = TRUST_COPY[locale];
  const r = runParseEval();
  const cities = City.options;
  const priced = cities.filter(hasTariffs).length;
  const landmarks = cities.reduce((n, city) => n + getLandmarks(city).length, 0);
  const sources = new Set(cities.flatMap((city) => getTariffs(city).sources.map((s) => s.id))).size;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-metro">{c.kicker}</p>
        <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">
          {c.heading} <span className="text-gradient">{c.headingEm}</span>
        </h1>
        <p className="mt-2 max-w-2xl text-ink-soft">{c.lede}</p>
      </header>

      <Card className="p-4 sm:p-6">
        <h2 className="text-xl font-extrabold">🧮 {c.splitTitle}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-line bg-paper p-4">
            <h3 className="font-bold text-leaf">{c.codeTitle}</h3>
            <ul className="mt-2 space-y-1.5 text-sm">
              {c.code.map((line) => (
                <li key={line} className="flex gap-2"><span aria-hidden className="text-leaf">✓</span>{line}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-line bg-paper p-4">
            <h3 className="font-bold text-metro">{c.aiTitle}</h3>
            <ul className="mt-2 space-y-1.5 text-sm">
              {c.ai.map((line) => (
                <li key={line} className="flex gap-2"><span aria-hidden className="text-metro">✦</span>{line}</li>
              ))}
            </ul>
          </div>
        </div>
        <Link href="/move" className={`${buttonClass("secondary", "sm")} mt-4`}>{c.tryIt} →</Link>
      </Card>

      <Card className="p-4 sm:p-6">
        <h2 className="text-xl font-extrabold">📏 {c.evalTitle}</h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-soft">{c.evalLede(r.cases, r.written)}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-night p-4 text-on-night">
            <p className="font-display text-4xl font-extrabold text-auto">{pct(r.correct, r.checks)}</p>
            <p className="text-sm text-on-night/80">{r.correct}/{r.checks} {c.fields}</p>
          </div>
          <div className="rounded-2xl bg-night p-4 text-on-night">
            <p className="font-display text-4xl font-extrabold text-auto">{r.fullyCorrect}/{r.cases}</p>
            <p className="text-sm text-on-night/80">{c.messages}</p>
          </div>
        </div>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {EVAL_FIELDS.filter((f) => r.fields[f].checks > 0).map((f) => (
            <li key={f} className="rounded-xl border border-line p-2.5 text-sm">
              <p className="text-ink-soft">{c.fieldNames[f]}</p>
              <p className="font-bold tabular-nums">
                {r.fields[f].correct}/{r.fields[f].checks} <span className="font-normal text-ink-soft">· {pct(r.fields[f].correct, r.fields[f].checks)}</span>
              </p>
            </li>
          ))}
        </ul>
        {r.misses.length ? (
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-semibold text-metro">{c.missesTitle} ({r.misses.length})</summary>
            <ul className="mt-2 space-y-1.5 text-sm">
              {r.misses.map((m) => (
                <li key={`${m.text}-${m.field}`} className="rounded-lg bg-paper p-2">
                  <span className="font-semibold">“{m.text}”</span>
                  <br />
                  <span className="text-ink-soft">{c.missLine(c.fieldNames[m.field], show(m.got), show(m.expected))}</span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
        <p className="mt-3 text-xs text-ink-soft">{c.evalNote}</p>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-4 sm:p-6">
          <h2 className="text-xl font-extrabold">🛟 {c.fallbackTitle}</h2>
          <ol className="mt-3 space-y-3">
            {c.fallback.map((f) => (
              <li key={f.title} className="border-l-4 border-auto pl-3">
                <p className="font-bold">{f.title}</p>
                <p className="text-sm text-ink-soft">{f.body}</p>
              </li>
            ))}
          </ol>
          <a href="/api/health" className="mt-3 inline-block text-sm font-semibold text-metro underline underline-offset-4">{c.health} ↗</a>
        </Card>

        <Card className="p-4 sm:p-6">
          <h2 className="text-xl font-extrabold">📚 {c.dataTitle}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {c.data(cities.length, priced, landmarks, sources).map((line) => (
              <li key={line} className="flex gap-2"><span aria-hidden>•</span>{line}</li>
            ))}
          </ul>
        </Card>

        <Card className="p-4 sm:p-6">
          <h2 className="text-xl font-extrabold">🏷️ {c.labelsTitle}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {c.labels.map((line) => (
              <li key={line} className="flex gap-2"><span aria-hidden>•</span>{line}</li>
            ))}
          </ul>
        </Card>

        <Card className="p-4 sm:p-6">
          <h2 className="text-xl font-extrabold">🔒 {c.privacyTitle}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {c.privacy.map((line) => (
              <li key={line} className="flex gap-2"><span aria-hidden>•</span>{line}</li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
