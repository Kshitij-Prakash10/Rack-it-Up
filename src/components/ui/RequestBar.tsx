"use client";

import { useId, ViewTransition, type ReactNode } from "react";

/**
 * Disclosure bar: "Once there's an answer, the question shrinks."
 * Renders a one-line summary with an Edit toggle when collapsed, and smoothly
 * expands the full form via CSS grid-template-rows (instant under reduced motion).
 */
export function RequestBar({
  expanded,
  onToggle,
  summary,
  editLabel = "Edit",
  doneLabel = "Hide",
  footer,
  viewTransitionName,
  children,
}: {
  expanded: boolean;
  onToggle: () => void;
  summary: ReactNode;
  editLabel?: string;
  doneLabel?: string;
  /** Controls that remain visible even when collapsed (e.g. Move priority pills). */
  footer?: ReactNode;
  /** Optional React 19.3 ViewTransition name for cross-route morphing (Plan → Move). */
  viewTransitionName?: string;
  children: ReactNode;
}) {
  const panelId = useId();
  const bar = (
    <div className="rounded-[20px] border border-[var(--line-soft)] bg-card shadow-[var(--lift-soft)]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-ink">
          {summary}
        </div>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={onToggle}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-bold text-ink transition-colors hover:border-metro hover:text-metro focus-visible:outline-2 focus-visible:outline-metro"
        >
          <span>{expanded ? doneLabel : editLabel}</span>
          <span aria-hidden className={`inline-block text-[10px] transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}>
            ▾
          </span>
        </button>
      </div>

      <div
        id={panelId}
        className={`sj-collapse ${expanded ? "sj-collapse-open" : ""}`}
        aria-hidden={!expanded}
      >
        <div className="overflow-hidden">
          <div className="border-t border-line px-4 pb-4 pt-3">{children}</div>
        </div>
      </div>

      {footer ? <div className="border-t border-line/70 px-4 py-2.5">{footer}</div> : null}
    </div>
  );

  if (viewTransitionName) {
    return (
      <ViewTransition name={viewTransitionName} share="morph" default="none">
        {bar}
      </ViewTransition>
    );
  }
  return bar;
}
