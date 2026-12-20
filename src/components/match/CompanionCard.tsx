"use client";

import { useState } from "react";
import type { Companion } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { formatInr } from "../format";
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
  soloInr,
}: {
  c: Companion;
  onBlock: () => void;
  onShare: () => void;
  meetingPoint: string;
  /** "Your share" line built from the matcher's split; null when this person isn't in that split. */
  shareLine: string | null;
  /** Best solo fare for this leg, for compact solo vs split context inside the card. */
  soloInr?: number;
}) {
  const [requested, setRequested] = useState(false);
  const [reported, setReported] = useState(false);
  const { t } = useI18n();
  const k = t.companion;
  const pct = scorePct(c.score);
  const apart = c.minutesApart === 0 ? k.sameTime : k.apart(Math.abs(c.minutesApart));

  return (
    <li className="flex h-full flex-col rounded-[20px] border border-line bg-card p-4">
      <div className="flex items-start gap-3">
        <span aria-hidden className="font-display grid h-11 w-11 shrink-0 place-items-center rounded-full bg-metro-soft text-lg font-extrabold text-metro">
          {c.firstName.charAt(0)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="truncate text-lg font-bold leading-tight text-ink">{c.firstName}</h3>
            <span className="shrink-0 rounded-full bg-leaf-soft px-2 py-0.5 text-xs font-extrabold tabular-nums text-leaf">
              {pct}%
            </span>
          </div>
          <p className="mt-0.5 text-xs font-semibold tabular-nums text-ink-soft">
            {k.leaves(c.departAt, apart)}
          </p>
          <p className="truncate text-xs text-ink-soft">{c.college}</p>
        </div>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between text-xs text-ink-soft">
          <span>{k.match}</span>
          <span className="font-semibold tabular-nums text-ink">{pct}%</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={k.score}>
          <div className="h-full rounded-full bg-leaf" style={{ width: `${pct}%` }} />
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

      <p className="mt-3 text-sm leading-relaxed text-ink">
        {c.why}
        <span className="ml-1.5 align-middle">
          <Badge>{c.whySource === "llm" ? k.ai : k.rules}</Badge>
        </span>
      </p>

      {shareLine ? (
        <div className="mt-3 rounded-xl border border-leaf/30 bg-leaf-soft/65 px-3 py-2 text-xs tabular-nums">
          <p className="font-bold text-ink">
            <span aria-hidden>🧾 </span>
            {shareLine}{" "}
            <span className="rounded bg-auto/40 px-1 font-normal text-ink" title={t.common.estTitle}>
              {t.common.est}
            </span>
          </p>
          {soloInr !== undefined ? (
            <p className="mt-0.5 text-ink-soft">
              vs {formatInr(soloInr)} solo
            </p>
          ) : null}
        </div>
      ) : null}

      <p className="mt-2.5 text-xs leading-relaxed text-ink-soft">
        <span aria-hidden>📍 </span>{k.meet(meetingPoint)}
      </p>

      <div className="mt-auto border-t border-line/70 pt-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {requested ? (
            <p role="status" className="rounded-full bg-leaf-soft px-3 py-1.5 text-xs font-semibold text-leaf">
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
          <span className="ml-auto flex gap-1.5">
            <Button size="sm" variant="danger" disabled={reported} onClick={() => setReported(true)}>
              {reported ? k.reported : k.report}
            </Button>
            <Button size="sm" variant="danger" onClick={onBlock}>
              {k.block}
            </Button>
          </span>
        </div>
        {reported ? <p className="mt-1.5 text-xs text-ink-soft">{k.reportNote}</p> : null}
      </div>
    </li>
  );
}
