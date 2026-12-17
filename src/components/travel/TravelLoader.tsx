import { AutoRickshaw } from "./RouteRibbon";

/** Shown while a plan is being built: an auto-rickshaw drives the lane until the result arrives.
 *  Visual only: the progress card above already announces the stage. */
export function TravelLoader() {
  return (
    <div aria-hidden className="overflow-hidden rounded-[20px] border border-line bg-card px-4 py-1">
      <div className="relative h-10">
        <div className="absolute inset-x-0 top-1/2 h-4 -translate-y-1/2 rounded-full bg-line" />
        <div className="absolute inset-x-2 top-1/2 h-0 -translate-y-1/2 border-t-2 border-dashed border-auto" />
        <svg viewBox="-24 -22 48 36" className="sj-drive absolute top-0 h-10 w-12">
          <AutoRickshaw />
        </svg>
      </div>
    </div>
  );
}
