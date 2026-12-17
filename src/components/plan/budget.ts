/**
 * User-facing budget status. The planner API tolerates ~10% overage when it
 * sets `withinBudget` / `feasible`; the UI always compares the exact total
 * with the exact budget the user asked for, so ₹1,915 vs ₹1,800 reads "₹115 over".
 */
export type BudgetStatus =
  | { kind: "none" }
  | { kind: "under"; leftInr: number }
  | { kind: "exact" }
  | { kind: "over"; overInr: number };

export function budgetStatus(totalInr: number, budgetInr: number | null): BudgetStatus {
  if (budgetInr === null || !Number.isFinite(budgetInr) || budgetInr <= 0) return { kind: "none" };
  const total = Math.round(totalInr);
  const budget = Math.round(budgetInr);
  if (total === budget) return { kind: "exact" };
  if (total < budget) return { kind: "under", leftInr: budget - total };
  return { kind: "over", overInr: total - budget };
}

/** Set the original slider value to the same step grid as the native range input. */
export function budgetSliderRange(budget: number) {
  const step = budget >= 2000 ? 100 : 50;
  const min = Math.max(step, Math.round((budget * 0.3) / step) * step);
  const max = Math.max(min + step, Math.round((budget * 1.5) / step) * step);
  const initialValue = Math.max(min, Math.min(max, Math.round(budget / step) * step));
  return { min, max, step, initialValue };
}

/** Share of the budget used, clamped to 0–100 for the progress bar; null without a budget. */
export function budgetUsedPct(totalInr: number, budgetInr: number | null): number | null {
  if (budgetInr === null || budgetInr <= 0) return null;
  return Math.max(0, Math.min(100, Math.round((totalInr / budgetInr) * 100)));
}

/** "1 person" / "3 people" — totals from computeTotals cover the whole group. */
export function groupLabel(partySize: number): string {
  const n = Math.max(1, Math.round(partySize));
  return n === 1 ? "1 person" : `${n} people`;
}

export interface BudgetPreset {
  id: "tight" | "yours" | "comfort";
  value: number;
}

/** Computed slider presets snapped to the slider grid: Tight (-25%), Yours, Comfort (+50%). */
export function budgetPresets(budget: number): BudgetPreset[] {
  const { min, max, step, initialValue } = budgetSliderRange(budget);
  const snap = (raw: number) => Math.max(min, Math.min(max, Math.round(raw / step) * step));
  return [
    { id: "tight", value: snap(budget * 0.75) },
    { id: "yours", value: initialValue },
    { id: "comfort", value: snap(budget * 1.5) },
  ];
}
