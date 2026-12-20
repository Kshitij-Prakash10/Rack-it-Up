"use client";

import { useI18n } from "@/i18n/client";
import { Card, Spinner } from "../../ui";
import { PROGRESS_COPY } from "./copy";
import styles from "./PlanStageTracker.module.css";

/**
 * The two real server stages behind a plan:
 * 1) parsing (`/api/parse`) -> 2) planning (`/api/plan`).
 * Never displays fabricated percentages or fake sub-steps.
 */
export function PlanProgress({ stage }: { stage: "parsing" | "planning" }) {
  const { locale } = useI18n();
  const c = PROGRESS_COPY[locale];
  const building = stage === "planning";
  const steps = [
    { id: "parse", index: 1, label: c.read, done: building, active: !building },
    { id: "plan", index: 2, label: c.build, done: false, active: building },
  ] as const;

  return (
    <Card className="rounded-[20px] border-metro/30 p-5" role="status" aria-live="polite">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-4">
        {steps.map((s, idx) => (
          <div key={s.id} className="contents">
            <div className={`flex items-center gap-3 ${s.active || s.done ? "text-ink" : "text-ink-soft"}`}>
              <span
                aria-hidden
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-extrabold tabular-nums ${
                  s.done
                    ? "bg-leaf text-white"
                    : s.active
                      ? `bg-auto text-on-auto ${styles.pulse}`
                      : "border-2 border-line bg-paper text-ink-soft"
                }`}
              >
                {s.done ? "✓" : s.active ? <Spinner /> : s.index}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">
                  {s.index} / {steps.length}
                </p>
                <p className="font-display text-base font-extrabold leading-tight">{s.label}</p>
              </div>
            </div>

            {idx === 0 ? (
              <div aria-hidden className={`hidden flex-1 sm:block ${styles.track}`}>
                {building ? <div className={styles.fill} style={{ width: "100%" }} /> : <div className={styles.flow} />}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      {/* Mobile horizontal route bar */}
      <div aria-hidden className={`mt-4 sm:hidden ${styles.track}`}>
        {building ? <div className={styles.fill} style={{ width: "100%" }} /> : <div className={styles.flow} />}
      </div>

      <p className="mt-4 rounded-xl bg-paper px-3.5 py-2.5 text-sm text-ink-soft">
        {building ? `${c.detail} ` : ""}
        {c.wait}
      </p>
    </Card>
  );
}
