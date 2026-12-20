"use client";

import type { TransportOption, TransportResponse } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { Badge, EstBadge } from "../ui";
import { formatCo2, formatInrRange, formatMeters, formatMinutes } from "../format";
import { publisherNames, routingAwareFareBadge, type SourceNames } from "./labels";
import { ModeStrip } from "./ModeStrip";
import { CalcPanel, type ExplainState } from "./CalcPanel";

function FareBadge({ option, routingSource }: { option: TransportOption; routingSource: TransportResponse["routingSource"] }) {
  const { t } = useI18n();
  switch (routingAwareFareBadge(option, routingSource)) {
    case "est":
      return <EstBadge />;
    case "tariff":
      return <Badge tone="leaf" title={t.option.tariffTitle}>{t.option.tariff}</Badge>;
    case "tariff-est-distance":
      return <Badge tone="auto" title={t.option.tariffEstTitle}>{t.option.tariffEst}</Badge>;
    default:
      return null;
  }
}

function PenaltyChips({ p }: { p: TransportOption["penalties"] }) {
  const { option: o } = useI18n().t;
  const chips: Array<{ k: string; label: string; title: string }> = [];
  if (p.nightWalk > 0) chips.push({ k: "nw", label: o.nightWalk, title: o.nightWalkTitle });
  if (p.nightBus > 0) chips.push({ k: "nb", label: o.nightBus, title: o.nightBusTitle });
  if (p.rain > 0) chips.push({ k: "rn", label: o.rain, title: o.rainTitle });
  if (chips.length === 0) return null;
  return (
    <>
      {chips.map((c) => (
        <Badge key={c.k} tone="signal" title={c.title}>
          {c.label}
        </Badge>
      ))}
    </>
  );
}

export interface OptionHighlights {
  cheapest?: boolean;
  fastest?: boolean;
  greenest?: boolean;
}

export function OptionCard({ option, recommended, highlights, routingSource, sourceNames, explain }: {
  option: TransportOption;
  recommended: boolean;
  highlights?: OptionHighlights;
  routingSource: TransportResponse["routingSource"];
  sourceNames: SourceNames;
  /** "How we calculated this" state for this comparison; omitted = no panel. */
  explain?: { state: ExplainState; load: () => void };
}) {
  const o = option;
  const { t } = useI18n();
  const publishers = publisherNames(o.sources, sourceNames);
  const sourceTitles = o.sources.map((id) => (sourceNames[id] ? `${sourceNames[id].publisher}: ${sourceNames[id].title}` : id)).join("\n");
  return (
    <li
      className={`rounded-[20px] border bg-card p-4 ${
        o.excluded ? "border-dashed border-line opacity-60" : recommended ? "border-2 border-ink shadow-[4px_4px_0_0_var(--color-auto)]" : "border-line"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs font-bold tabular-nums ${o.excluded ? "bg-line text-ink-soft" : recommended ? "bg-auto text-on-auto" : "bg-paper text-ink-soft"}`}>
              {o.excluded ? "—" : o.rank}
            </span>
            <h3 className="text-[17px] font-bold leading-tight">{o.label}</h3>
            {recommended && !o.excluded ? <Badge tone="ink">{t.option.pick}</Badge> : null}
            {!o.excluded && highlights?.cheapest ? <Badge tone="leaf">{t.prefsLabel.cheapest}</Badge> : null}
            {!o.excluded && highlights?.fastest ? <Badge tone="metro">{t.prefsLabel.fastest}</Badge> : null}
            {!o.excluded && highlights?.greenest ? <Badge tone="leaf">🌿 {t.prefsLabel.greenest}</Badge> : null}
          </div>
          {o.excluded && o.excludedReason ? <p className="mt-1 text-sm text-signal">{t.option.notSuggested(o.excludedReason)}</p> : null}
        </div>
        <div className="shrink-0 text-right">
          <p className="font-display text-xl font-extrabold leading-tight tabular-nums">{formatInrRange(o.costMinInr, o.costMaxInr)}</p>
          <div className="mt-0.5 flex justify-end gap-1">
            <FareBadge option={o} routingSource={routingSource} />
          </div>
        </div>
      </div>

      <div className="mt-3">
        <ModeStrip segments={o.segments} muted={o.excluded} />
      </div>

      <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums">
        <div className="flex gap-1">
          <dt className="sr-only">{t.option.time}</dt>
          <dd>
            <span className="font-semibold">{formatMinutes(o.minutes)}</span> <span className="text-ink-soft">{t.option.estTraffic}</span>
          </dd>
        </div>
        <div className="flex gap-1">
          <dt className="text-ink-soft">{t.option.traffic}</dt>
          <dd className="font-semibold">×{o.trafficMultiplier.toFixed(2)}</dd>
        </div>
        <div className="flex gap-1">
          <dt className="text-ink-soft">{t.option.walk}</dt>
          <dd className="font-semibold">{o.walkMeters > 0 ? formatMeters(o.walkMeters) : t.option.none}</dd>
        </div>
        <div className="flex gap-1">
          <dt className="text-ink-soft">CO₂</dt>
          <dd className="font-semibold">
            {formatCo2(o.co2g)}
            {o.co2Estimated ? <span className="font-normal text-ink-soft">{t.option.est}</span> : null}
          </dd>
        </div>
      </dl>

      {o.penalties.nightWalk > 0 || o.penalties.nightBus > 0 || o.penalties.rain > 0 || o.sources.length > 0 ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <PenaltyChips p={o.penalties} />
          {o.sources.length > 0 ? (
            <span className="text-xs text-ink-soft" title={sourceTitles}>
              {t.option.sources(publishers.join(", "))}
            </span>
          ) : null}
        </div>
      ) : null}
      {explain ? <CalcPanel option={o} state={explain.state} onLoad={explain.load} /> : null}
    </li>
  );
}
