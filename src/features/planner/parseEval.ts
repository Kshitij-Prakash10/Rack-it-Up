import { z } from "zod";
import evalSet from "../../../data/eval/parse-set.json";
import { Constraints } from "@/lib/schemas";
import { offlineParse } from "./parse";

/**
 * Scores the no-AI request parser on our hand-written test set
 * (data/eval/parse-set.json). Only the fields a message states are scored.
 * Pure and offline, so the trust page can show it at build time.
 */

export const EVAL_FIELDS = ["city", "days", "budgetInr", "partySize", "departAt", "preference", "safety", "womenOnlyCompanions"] as const;
export type EvalField = (typeof EVAL_FIELDS)[number];

const EvalCase = z.object({ text: z.string().min(1), expect: Constraints.pick(Object.fromEntries(EVAL_FIELDS.map((f) => [f, true])) as Record<EvalField, true>).partial() });
export const EvalSet = z.object({ about: z.string(), written: z.string(), cases: z.array(EvalCase).min(1) });

export interface ParseEval {
  cases: number;
  checks: number;
  correct: number;
  /** cases where every stated field was read correctly */
  fullyCorrect: number;
  fields: Record<EvalField, { checks: number; correct: number }>;
  misses: { text: string; field: EvalField; expected: unknown; got: unknown }[];
  written: string;
}

export function runParseEval(set: z.infer<typeof EvalSet> = EvalSet.parse(evalSet)): ParseEval {
  const fields = Object.fromEntries(EVAL_FIELDS.map((f) => [f, { checks: 0, correct: 0 }])) as ParseEval["fields"];
  const misses: ParseEval["misses"] = [];
  let checks = 0;
  let correct = 0;
  let fullyCorrect = 0;
  for (const c of set.cases) {
    const got = offlineParse({ text: c.text, city: null });
    let allRight = true;
    for (const field of EVAL_FIELDS) {
      if (!(field in c.expect)) continue;
      const expected = c.expect[field];
      checks++;
      fields[field].checks++;
      if (got[field] === expected) {
        correct++;
        fields[field].correct++;
      } else {
        allRight = false;
        misses.push({ text: c.text, field, expected, got: got[field] });
      }
    }
    if (allRight) fullyCorrect++;
  }
  return { cases: set.cases.length, checks, correct, fullyCorrect, fields, misses, written: set.written };
}
