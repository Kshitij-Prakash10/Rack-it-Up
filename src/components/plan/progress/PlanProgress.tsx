"use client";

import { useI18n } from "@/i18n/client";
import { Card, Spinner } from "../../ui";
import { PROGRESS_COPY } from "./copy";

/** The two requests behind a plan. Only real stages are shown: the server doesn't report anything finer. */
export function PlanProgress({ stage }: { stage: "parsing" | "planning" }) {
  const { locale } = useI18n();
  const c = PROGRESS_COPY[locale];
  const building = stage === "planning";
  const steps = [
    { label: c.read, done: building, active: !building },
    { label: c.build, done: false, active: building },
  ];
  return (
    <Card className="p-4 sm:p-5" role="status">
      <ol className="space-y-3">
        {steps.map((s, i) => (
          <li key={s.label} className={`flex items-center gap-3 ${s.active || s.done ? "" : "text-ink-soft"}`}>
            <span aria-hidden className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-bold ${s.done ? "bg-leaf text-white" : s.active ? "bg-auto text-on-auto" : "border border-line"}`}>
              {s.done ? "✓" : s.active ? <Spinner /> : i + 1}
            </span>
            <span className="font-semibold">{s.label}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-ink-soft">{building ? `${c.detail} ` : ""}{c.wait}</p>
    </Card>
  );
}
