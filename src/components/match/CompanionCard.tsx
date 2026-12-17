"use client";

import { useState } from "react";
import type { Companion } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { PinIcon, ReceiptIcon, ShieldIcon } from "../icons";
import { Badge, Button } from "../ui";

function scorePct(score: number): number {
  const s = score > 1 ? score / 100 : score;
  return Math.max(0, Math.min(100, Math.round(s * 100)));
}

export function CompanionCard({
  c,
  onBlock,
  onShare,
  meetingPoint,
  shareLine,
}: {
  c: Companion;
  onBlock: () => void;
  onShare: () => void;
  meetingPoint: string;
  /** "Your share" line built from the matcher's split; null when this person isn't in that split. */
  shareLine: string | null;
}) {
  const [requested, setRequested] = useState(false);
  const [reported, setReported] = useState(false);
  const { t } = useI18n();
  const k = t.companion;
  const pct = scorePct(c.score);
  const apart = c.minutesApart === 0 ? k.sameTime : k.apart(Math.abs(c.minutesApart));

  return (
    <li className="flex h-full flex-col rounded-[20px] border border-[var(--line-soft)] bg-card p-4 shadow-[var(--lift-soft)]">
      <div className="flex items-start gap-3">
        <span aria-hidden className="font-display grid h-11 w-11 shrink-0 place-items-center rounded-full bg-metro-soft text-lg font-extrabold text-metro">
          {c.firstName.charAt(0)}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-1 text-lg font-bold leading-tight">{c.firstName}</h3>
          <p className="line-clamp-1 text-xs font-medium text-ink-soft">
            {k.leaves(c.departAt, apart)}
          </p>
          <p className="mt-0.5 line-clamp-1 text-sm text-ink-soft">{c.college}</p>
        </div>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between text-xs text-ink-soft">
          <span>{k.match}</span>
          <span className="font-semibold text-ink">{pct}%</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={k.score}>
          <div className="h-full rounded-full bg-leaf transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {c.sharedInterests.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {c.sharedInterests.map((i) => (
            <Badge key={i} tone="metro">
              {t.match.interestNames[i] ?? i}
            </Badge>
          ))}
        </div>
      ) : null}

      <p className="mt-3 text-[15px] leading-relaxed">
        {c.why}
        <span className="ml-1.5 align-middle">
          <Badge>{c.whySource === "llm" ? k.ai : k.rules}</Badge>
        </span>
      </p>

      {shareLine ? (
        <p className="mt-2.5 flex items-center gap-1.5 text-sm font-semibold">
          <ReceiptIcon size={15} className="text-metro" />
          <span>
            {shareLine}{" "}
            <span className="rounded bg-auto/40 px-1 font-normal text-ink" title={t.common.estTitle}>
              {t.common.est}
            </span>
          </span>
        </p>
      ) : null}

      <p className="mt-2 flex items-start gap-1.5 text-sm text-ink-soft">
        <PinIcon size={15} className="mt-0.5 text-metro" />
        <span>{k.meet(meetingPoint)}</span>
      </p>

      <div className="mt-auto pt-4">
        <div className="flex flex-wrap items-center gap-2">
          {requested ? (
            <p role="status" className="sj-pop inline-flex items-center gap-1.5 rounded-full bg-leaf-soft px-3 py-1.5 text-sm font-semibold text-leaf">
              <span aria-hidden>✓</span>
              {k.requested}
            </p>
          ) : (
            <Button size="sm" onClick={() => setRequested(true)}>
              {k.request}
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={onShare}>
            {k.share}
          </Button>
        </div>
        <div className="mt-2 flex items-center gap-1.5 border-t border-line/70 pt-2">
          <Button size="sm" variant="danger" disabled={reported} onClick={() => setReported(true)} className="flex-1 text-xs">
            <ShieldIcon size={13} />
            {reported ? k.reported : k.report}
          </Button>
          <Button size="sm" variant="danger" onClick={onBlock} className="flex-1 text-xs">
            {k.block}
          </Button>
        </div>
        {reported ? <p className="mt-1.5 text-xs text-ink-soft">{k.reportNote}</p> : null}
      </div>
    </li>
  );
}
