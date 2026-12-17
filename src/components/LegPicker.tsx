"use client";

import { useI18n } from "@/i18n/client";
import type { LandmarkLite } from "./landmarks";

const selectCls =
  "w-full appearance-none rounded-xl border border-line bg-card px-3 py-2.5 pr-8 text-[15px] font-medium text-ink focus:border-metro";

function LandmarkSelect({ id, label, value, onChange, landmarks, className = "" }: { id: string; label: string; value: string; onChange: (v: string) => void; landmarks: LandmarkLite[]; className?: string }) {
  const known = landmarks.some((l) => l.id === value);
  return (
    <label htmlFor={id} className={`block min-w-0 ${className}`}>
      <span className="mb-1 block text-sm font-medium text-ink-soft">{label}</span>
      <span className="relative block">
        <select id={id} className={selectCls} value={value} onChange={(e) => onChange(e.target.value)}>
          {!known && value ? <option value={value}>{value}</option> : null}
          {landmarks.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
              {l.area && !l.name.toLowerCase().includes(l.area.toLowerCase()) ? ` — ${l.area}` : ""}
            </option>
          ))}
        </select>
        <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft">
          ▾
        </span>
      </span>
    </label>
  );
}

export function LegPicker({
  from,
  to,
  onFrom,
  onTo,
  landmarks,
}: {
  from: string;
  to: string;
  onFrom: (v: string) => void;
  onTo: (v: string) => void;
  landmarks: LandmarkLite[];
}) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[1fr_auto_1fr]">
      <LandmarkSelect id="leg-from" label={t.common.from} value={from} onChange={onFrom} landmarks={landmarks} />
      <div className="flex justify-center sm:mb-1">
        <button
          type="button"
          onClick={() => {
            onFrom(to);
            onTo(from);
          }}
          className="press inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-line bg-card px-3 text-xs font-bold text-ink-soft hover:border-metro hover:text-metro sm:w-9 sm:px-0 sm:text-base"
          aria-label={t.common.swap}
          title={t.common.swapShort}
        >
          <span aria-hidden>⇄</span>
          <span className="sm:hidden">{t.common.swapShort}</span>
        </button>
      </div>
      <LandmarkSelect id="leg-to" label={t.common.to} value={to} onChange={onTo} landmarks={landmarks} />
    </div>
  );
}

export const fieldLabel = "mb-1 block text-sm font-medium text-ink-soft";
export const inputCls = "w-full rounded-xl border border-line bg-card px-3 py-2.5 text-[15px] font-medium text-ink focus:border-metro";

/** Segmented control (radio group) */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  compact = false,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (v: T) => void;
  compact?: boolean;
}) {
  return (
    <fieldset>
      <legend className={compact ? "sr-only" : fieldLabel}>{label}</legend>
      <div className="flex flex-wrap gap-1 rounded-2xl border border-line bg-paper p-1">
        {options.map((o) => {
          const active = o.value === value;
          return (
            <label
              key={o.value}
              className={`relative cursor-pointer rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-metro ${
                active ? "bg-ink text-paper shadow-sm" : "text-ink-soft hover:bg-metro-soft hover:text-metro"
              }`}
            >
              <input type="radio" className="sr-only" name={label} value={o.value} checked={active} onChange={() => onChange(o.value)} />
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-line transition-colors peer-checked:bg-leaf peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-metro" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
      <span>
        <span className="block text-[15px] font-semibold">{label}</span>
        {hint ? <span className="block text-sm text-ink-soft">{hint}</span> : null}
      </span>
    </label>
  );
}
