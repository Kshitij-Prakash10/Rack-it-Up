"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/i18n/client";

type Tone = "neutral" | "metro" | "teal" | "leaf" | "signal" | "auto" | "ink";

const tones: Record<Tone, string> = {
  neutral: "bg-elevated text-ink-soft border-line",
  metro: "bg-metro-soft text-metro border-metro/25",
  teal: "bg-teal-soft text-teal border-teal/25",
  leaf: "bg-leaf-soft text-leaf border-leaf/25",
  signal: "bg-signal-soft text-signal border-signal/25",
  auto: "bg-auto/25 text-ink border-auto-deep/30",
  ink: "bg-ink text-paper border-ink",
};

export function Badge({ tone = "neutral", children, title, className = "" }: { tone?: Tone; children: ReactNode; title?: string; className?: string }) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/** Marks a rupee figure that is an estimate, not an official tariff. */
export function EstBadge({ title }: { title?: string }) {
  const { t } = useI18n();
  return (
    <Badge tone="auto" title={title ?? t.common.estTitle}>
      {t.common.est}
    </Badge>
  );
}

/** Shown when the server answered from rules / fixtures instead of the AI model. */
export function OfflineBadge({ source }: { source?: string | null }) {
  const { t } = useI18n();
  if (source && source !== "fallback" && source !== "fixture") return null;
  const fixture = source === "fixture";
  return (
    <Badge
      tone="neutral"
      title={fixture ? t.common.demoTitle : t.common.offlineTitle}
    >
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-ink-soft" />
      {fixture ? t.common.demoBadge : t.common.offlineBadge}
    </Badge>
  );
}
