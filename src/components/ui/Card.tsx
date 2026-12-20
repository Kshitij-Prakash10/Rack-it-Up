import type { ComponentProps, ReactNode } from "react";

export function Card({ className = "", ...rest }: ComponentProps<"section">) {
  return <section className={`rounded-[20px] border border-line bg-card shadow-[var(--lift-soft)] ${className}`} {...rest} />;
}

export function CardHeader({ title, aside, sub }: { title: string; aside?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="font-display text-lg font-bold leading-tight text-ink">{title}</h2>
        {sub ? <p className="mt-0.5 text-sm text-ink-soft">{sub}</p> : null}
      </div>
      {aside ? <div className="flex flex-wrap items-center gap-1.5">{aside}</div> : null}
    </div>
  );
}
