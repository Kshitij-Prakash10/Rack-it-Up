import type { TransportOption, TransportResponse } from "@/lib/schemas";
import { Badge, EstBadge } from "../ui";
import { formatCo2, formatInrRange, formatMeters, formatMinutes } from "../format";
import { publisherNames, routingAwareFareBadge, type SourceNames } from "./labels";
import { ModeStrip } from "./ModeStrip";

function FareBadge({ option, routingSource }: { option: TransportOption; routingSource: TransportResponse["routingSource"] }) {
  switch (routingAwareFareBadge(option, routingSource)) {
    case "est":
      return <EstBadge />;
    case "tariff":
      return <Badge tone="leaf" title="Published tariff on road distance">tariff</Badge>;
    case "tariff-est-distance":
      return <Badge tone="auto" title="Published tariff applied to a straight-line distance estimate">tariff · est. distance</Badge>;
    default:
      return null;
  }
}

function PenaltyChips({ p }: { p: TransportOption["penalties"] }) {
  const chips: Array<{ k: string; label: string; title: string }> = [];
  if (p.nightWalk > 0) chips.push({ k: "nw", label: "🌙 Night walk", title: "Long walk after dark — scored lower" });
  if (p.nightBus > 0) chips.push({ k: "nb", label: "🌙 Night bus", title: "Late-night bus waits — scored lower" });
  if (p.rain > 0) chips.push({ k: "rn", label: "🌧️ Rain", title: "Rain likely — walking legs scored lower" });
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

export function OptionCard({ option, recommended, routingSource, sourceNames }: {
  option: TransportOption;
  recommended: boolean;
  routingSource: TransportResponse["routingSource"];
  sourceNames: SourceNames;
}) {
  const o = option;
  const publishers = publisherNames(o.sources, sourceNames);
  const sourceTitles = o.sources.map((id) => (sourceNames[id] ? `${sourceNames[id].publisher}: ${sourceNames[id].title}` : id)).join("\n");
  return (
    <li
      className={`rounded-[16px] border bg-card p-3.5 sm:p-4 ${
        o.excluded ? "border-dashed border-line opacity-60" : recommended ? "border-2 border-ink shadow-[4px_4px_0_0_var(--color-auto)]" : "border-line"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs font-bold ${o.excluded ? "bg-line text-ink-soft" : recommended ? "bg-auto text-ink" : "bg-paper text-ink-soft"}`}>
              {o.excluded ? "—" : o.rank}
            </span>
            <h3 className="text-[17px] font-bold leading-tight">{o.label}</h3>
            {recommended && !o.excluded ? <Badge tone="ink">Our pick</Badge> : null}
          </div>
          {o.excluded && o.excludedReason ? <p className="mt-1 text-sm text-signal">Not suggested: {o.excludedReason}</p> : null}
        </div>
        <div className="shrink-0 text-right">
          <p className="font-display text-xl font-extrabold leading-tight">{formatInrRange(o.costMinInr, o.costMaxInr)}</p>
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
          <dt className="sr-only">Time</dt>
          <dd>
            <span className="font-semibold">{formatMinutes(o.minutes)}</span> <span className="text-ink-soft">est. traffic</span>
          </dd>
        </div>
        <div className="flex gap-1">
          <dt className="text-ink-soft">Traffic</dt>
          <dd className="font-semibold">×{o.trafficMultiplier.toFixed(2)}</dd>
        </div>
        <div className="flex gap-1">
          <dt className="text-ink-soft">Walk</dt>
          <dd className="font-semibold">{o.walkMeters > 0 ? formatMeters(o.walkMeters) : "none"}</dd>
        </div>
        <div className="flex gap-1">
          <dt className="text-ink-soft">CO2</dt>
          <dd className="font-semibold">
            {formatCo2(o.co2g)}
            {o.co2Estimated ? <span className="font-normal text-ink-soft"> est.</span> : null}
          </dd>
        </div>
      </dl>

      {o.penalties.nightWalk > 0 || o.penalties.nightBus > 0 || o.penalties.rain > 0 || o.sources.length > 0 ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <PenaltyChips p={o.penalties} />
          {o.sources.length > 0 ? (
            <span className="text-xs text-ink-soft" title={sourceTitles}>
              Sources: {publishers.join(", ")}
            </span>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
