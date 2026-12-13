import type { ReactNode } from "react";

type Tone = "neutral" | "metro" | "leaf" | "signal" | "auto" | "ink";

const tones: Record<Tone, string> = {
  neutral: "bg-paper text-ink-soft border-line",
  metro: "bg-metro-soft text-metro border-metro/20",
  leaf: "bg-leaf-soft text-leaf border-leaf/20",
  signal: "bg-signal-soft text-signal border-signal/20",
  auto: "bg-auto/30 text-ink border-auto-deep/30",
  ink: "bg-brand text-white border-brand",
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
export function EstBadge({ title = "Estimated — not an official fare" }: { title?: string }) {
  return (
    <Badge tone="auto" title={title}>
      ~₹ est.
    </Badge>
  );
}

/** Shown when the server answered from rules / fixtures instead of the AI model. */
export function OfflineBadge({ source }: { source?: string | null }) {
  if (source && source !== "fallback" && source !== "fixture") return null;
  const fixture = source === "fixture";
  return (
    <Badge
      tone="neutral"
      title={fixture ? "Answered from a saved example; no AI call" : "Answered using rules. All numbers are computed in code."}
    >
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-ink-soft" />
      {fixture ? "Demo mode — cached answer" : "AI offline — rule-based mode"}
    </Badge>
  );
}
