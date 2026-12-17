import { AutoRickshaw, Bus, MetroCoach } from "./RouteRibbon";

/** Shown while a route/plan/match is building: a vehicle drives the lane until the result arrives.
 *  Visual only: the progress card or status text already announces the stage. */
export function TravelLoader({ vehicle = "auto" }: { vehicle?: "auto" | "metro" | "bus" }) {
  const isRail = vehicle === "metro";
  return (
    <div aria-hidden className="overflow-hidden rounded-[20px] border border-[var(--line-soft)] bg-card px-4 py-1 shadow-[var(--lift-soft)]">
      <div className="relative h-10">
        <div className={`absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-full ${isRail ? "h-2 bg-metro/35" : "h-4 bg-line"}`} />
        {!isRail ? <div className="absolute inset-x-2 top-1/2 h-0 -translate-y-1/2 border-t-2 border-dashed border-auto" /> : null}
        <svg viewBox={isRail ? "-30 -18 60 32" : "-24 -22 48 36"} className={`sj-drive absolute top-0 h-10 ${isRail ? "w-16" : "w-12"}`}>
          {vehicle === "metro" ? <MetroCoach /> : vehicle === "bus" ? <Bus /> : <AutoRickshaw />}
        </svg>
      </div>
    </div>
  );
}
