"use client";

import { ViewTransition } from "react";
import type { TransportOption, TransportResponse } from "@/lib/schemas";
import { useI18n } from "@/i18n/client";
import { MoonIcon, RainIcon } from "../icons";
import { Badge, EstBadge, FareMeter } from "../ui";
import { formatCo2, formatInrRange, formatMeters, formatMinutes } from "../format";
import { publisherNames, routingAwareFareBadge, type SourceNames } from "./labels";
import { ModeStrip } from "./ModeStrip";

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
  const chips: Array<{ k: string; label: string; title: string; kind: "night" | "rain" }> = [];
  if (p.nightWalk > 0) chips.push({ k: "nw", label: o.nightWalk, title: o.nightWalkTitle, kind: "night" });
  if (p.nightBus > 0) chips.push({ k: "nb", label: o.nightBus, title: o.nightBusTitle, kind: "night" });
  if (p.rain > 0) chips.push({ k: "rn", label: o.rain, title: o.rainTitle, kind: "rain" });
  if (chips.length === 0) return null;
  return (
    <>
      {chips.map((c) => (
        <Badge key={c.k} tone="signal" title={c.title}>
          {c.kind === "rain" ? <RainIcon size={13} /> : <MoonIcon size={13} />}
          {c.label}
        </Badge>
      ))}
    </>
  );
}

export function OptionCard({ option, recommended, routingSource, sourceNames }: {
  option: TransportOption;
  recommended: boolean;
  routingSource: TransportResponse["routingSource"];
  sourceNames: SourceNames;
}) {
  const o = option;
  const { t } = useI18n();
  const publishers = publisherNames(o.sources, sourceNames);
  const sourceTitles = o.sources.map((id) => (sourceNames[id] ? `${sourceNames[id].publisher}: ${sourceNames[id].title}` : id)).join("\n");
  return (
    <ViewTransition name={`opt-${o.id}`} share="rerank" default="none">
      <li
        className={`rounded-[20px] border bg-card p-3.5 transition-shadow sm:p-4 ${
          o.excluded
            ? "border-dashed border-line opacity-60"
            : recommended
              ? "border-2 border-ink shadow-[var(--lift-press)]"
              : "border-[var(--line-soft)] shadow-[var(--lift-soft)]"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs font-bold ${o.excluded ? "bg-line text-ink-soft" : recommended ? "bg-auto text-on-auto" : "bg-paper text-ink-soft"}`}>
                {o.excluded ? "—" : o.rank}
              </span>
              <h3 className="text-[17px] font-bold leading-tight">{o.label}</h3>
              {recommended && !o.excluded ? <Badge tone="ink">{t.option.pick}</Badge> : null}
            </div>
            {o.excluded && o.excludedReason ? <p className="mt-1 text-sm text-signal">{t.option.notSuggested(o.excludedReason)}</p> : null}
          </div>
          <div className="shrink-0 text-right">
            <p className="font-display text-2xl font-extrabold leading-tight">
              <FareMeter text={formatInrRange(o.costMinInr, o.costMaxInr)} />
            </p>
            <div className="mt-0.5 flex justify-end gap-1">
              <FareBadge option={o} routingSource={routingSource} />
            </div>
          </div>
        </div>

        <div className="mt-3">
          <ModeStrip segments={o.segments} muted={o.excluded} />
        </div>

        <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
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
            <dt className="text-ink-soft">CO2</dt>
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
      </li>
    </ViewTransition>
  );
}
