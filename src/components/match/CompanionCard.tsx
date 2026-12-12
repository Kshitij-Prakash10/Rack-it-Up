"use client";

import { useState } from "react";
import type { Companion } from "@/lib/schemas";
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
}: {
  c: Companion;
  onBlock: () => void;
  onShare: () => void;
  meetingPoint: string;
}) {
  const [requested, setRequested] = useState(false);
  const [reported, setReported] = useState(false);
  const pct = scorePct(c.score);
  const apart = c.minutesApart === 0 ? "Same time as you" : `${Math.abs(c.minutesApart)} min apart`;

  return (
    <li className="rounded-[18px] border border-line bg-card p-4">
      <div className="flex items-start gap-3">
        <span aria-hidden className="font-display grid h-11 w-11 shrink-0 place-items-center rounded-full bg-metro-soft text-lg font-extrabold text-metro">
          {c.firstName.charAt(0)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <h3 className="text-lg font-bold leading-tight">{c.firstName}</h3>
            <span className="text-sm text-ink-soft">
              Leaves {c.departAt} · {apart}
            </span>
          </div>
          <p className="text-sm text-ink-soft">{c.college}</p>
        </div>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between text-xs text-ink-soft">
          <span>Match</span>
          <span className="font-semibold text-ink">{pct}%</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Match score">
          <div className="h-full rounded-full bg-leaf" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {c.sharedInterests.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {c.sharedInterests.map((i) => (
            <Badge key={i} tone="metro">
              {i}
            </Badge>
          ))}
        </div>
      ) : null}

      <p className="mt-3 text-[15px] leading-relaxed">
        {c.why}
        <span className="ml-1.5 align-middle">
          <Badge>{c.whySource === "llm" ? "AI summary" : "Rule-based"}</Badge>
        </span>
      </p>

      <p className="mt-2 text-sm text-ink-soft">
        <span aria-hidden>📍 </span>Meet at {meetingPoint}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {requested ? (
          <p role="status" className="rounded-full bg-leaf-soft px-3 py-1.5 text-sm font-semibold text-leaf">
            Request sent — contact is shared only if both accept
          </p>
        ) : (
          <Button size="sm" onClick={() => setRequested(true)}>
            Request to connect
          </Button>
        )}
        <Button size="sm" variant="secondary" onClick={onShare}>
          Share trip
        </Button>
        <span className="ml-auto flex gap-1">
          <Button size="sm" variant="ghost" disabled={reported} onClick={() => setReported(true)}>
            {reported ? "Reported" : "Report"}
          </Button>
          <Button size="sm" variant="danger" onClick={onBlock}>
            Block
          </Button>
        </span>
      </div>
      {reported ? <p className="mt-1 text-xs text-ink-soft">Thanks — reports are reviewed. (Demo: nothing is sent.)</p> : null}
    </li>
  );
}
