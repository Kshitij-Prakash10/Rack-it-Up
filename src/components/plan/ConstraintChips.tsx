"use client";

import type { Constraints, Preference } from "@/lib/schemas";
import { formatInr, prettifyId } from "../format";

const PREFS: Preference[] = ["balanced", "cheapest", "fastest", "greenest", "safest"];

const chip = "inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-sm";
const chipInput = "w-20 rounded-md bg-paper px-1.5 py-0.5 text-right font-semibold text-ink focus:outline focus:outline-2 focus:outline-metro";

export function ConstraintChips({
  value,
  onChange,
  nameOf,
}: {
  value: Constraints;
  onChange: (c: Constraints) => void;
  nameOf: (id: string) => string;
}) {
  const set = <K extends keyof Constraints>(k: K, v: Constraints[K]) => onChange({ ...value, [k]: v });
  const from = value.originLandmarkId ? nameOf(value.originLandmarkId) : value.originText;
  const to = value.destinationLandmarkId ? nameOf(value.destinationLandmarkId) : value.destinationText;

  return (
    <div className="flex flex-wrap gap-2" aria-label="What we understood">
      <span className={chip}>
        <span aria-hidden>📍</span>
        <span className="font-semibold">{prettifyId(value.city)}</span>
      </span>

      <span className={chip}>
        <span className="text-ink-soft">Days</span>
        <button type="button" aria-label="Fewer days" className="grid h-6 w-6 place-items-center rounded-full bg-paper font-bold hover:bg-metro-soft disabled:opacity-40" disabled={value.days <= 1} onClick={() => set("days", value.days - 1)}>
          −
        </button>
        <span className="w-4 text-center font-semibold">{value.days}</span>
        <button type="button" aria-label="More days" className="grid h-6 w-6 place-items-center rounded-full bg-paper font-bold hover:bg-metro-soft disabled:opacity-40" disabled={value.days >= 7} onClick={() => set("days", value.days + 1)}>
          +
        </button>
      </span>

      <label className={chip}>
        <span className="text-ink-soft">Budget ₹</span>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          step={100}
          className={chipInput}
          value={value.budgetInr ?? ""}
          placeholder="none"
          onChange={(e) => {
            const n = e.target.value === "" ? null : Math.max(0, Math.round(Number(e.target.value)));
            set("budgetInr", n === null || Number.isFinite(n) ? n : value.budgetInr);
          }}
        />
      </label>

      <button
        type="button"
        role="switch"
        aria-checked={value.safety === "high"}
        aria-describedby="plan-night-rules"
        onClick={() => set("safety", value.safety === "high" ? "standard" : "high")}
        className={`${chip} font-semibold ${value.safety === "high" ? "border-leaf bg-leaf-soft text-leaf" : "text-ink-soft"}`}
      >
        <span aria-hidden>{value.safety === "high" ? "🌙" : "○"}</span>
        Night rules {value.safety === "high" ? "on" : "off"}
      </button>

      <label className={chip}>
        <span className="text-ink-soft">People</span>
        <select className="rounded-md bg-paper px-1 py-0.5 font-semibold" value={value.partySize} onChange={(e) => set("partySize", Number(e.target.value))}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>

      <label className={chip}>
        <span className="text-ink-soft">Prefer</span>
        <select className="rounded-md bg-paper px-1 py-0.5 font-semibold capitalize" value={value.preference} onChange={(e) => set("preference", e.target.value as Preference)}>
          {PREFS.map((p) => (
            <option key={p} value={p}>
              {p === "safest" ? "Safety first" : p}
            </option>
          ))}
        </select>
      </label>

      {value.departAt ? (
        <span className={chip}>
          <span className="text-ink-soft">Start</span>
          <span className="font-semibold">{value.departAt}</span>
        </span>
      ) : null}
      {from || to ? (
        <span className={chip}>
          <span className="font-semibold">{from ?? "?"}</span>
          <span aria-hidden className="text-ink-soft">→</span>
          <span className="font-semibold">{to ?? "?"}</span>
        </span>
      ) : null}
      {value.interests.map((i) => (
        <span key={i} className={`${chip} border-metro/20 bg-metro-soft text-metro`}>
          {i}
        </span>
      ))}
      <p id="plan-night-rules" className="basis-full text-xs text-ink-soft">
        Night rules after 21:00: long walks and late buses rank lower
      </p>
      {value.budgetInr !== null ? <span className="sr-only">Budget {formatInr(value.budgetInr)}</span> : null}
    </div>
  );
}
