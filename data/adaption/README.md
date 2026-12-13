# Adaption data for the SmartJourney parser

Synthetic intent data and evaluation tooling for the **frozen** `Constraints` contract
(`src/lib/schemas/constraints.ts`, enums from `src/lib/schemas/enums.ts`), plus the record of the
Adaption Invent job behind it. Owner D. Standard-library Python only, no new dependencies, and
nothing here runs inside a user request — `/api/parse` is untouched.

No personal data, no `.env*` files, no API keys in this folder.

## Files

| File | What it is |
|---|---|
| `seed_intent_dataset.jsonl` | 12 small synthetic seed rows: `{"prompt": "...", "completion": "<JSON string>"}` |
| `holdout_eval.jsonl` | 26 ground-truth rows (disjoint from the seed set) for evaluation only |
| `scripts/adaption/validate_export.py` | Validates JSONL structure, fields, types, ranges and enums |
| `scripts/adaption/evaluate_parse_api.py` | Scores a running local `/api/parse` against the holdout |

## Contract

Every `completion` is a JSON **string** holding exactly the 15 required `Constraints` fields:
`city`, `originText`, `destinationText`, `originLandmarkId`, `destinationLandmarkId`, `days`,
`budgetInr`, `partySize`, `departAt`, `timeSlot`, `preference`, `safety`, `language`, `interests`,
`womenOnlyCompanions`.

- `originLandmarkId` and `destinationLandmarkId` are always `null` — the app resolves landmark IDs in
  code (`resolvePlaceText`), never in the model output.
- Enums: `city` `bengaluru|delhi`; `timeSlot` `early_morning|morning_peak|midday|evening_peak|night|late_night`;
  `preference` `balanced|cheapest|fastest|greenest|safest`; `safety` `standard|high`; `language` `en|hi|hinglish`.
- Ranges: `days` 1–7, `partySize` 1–6, `budgetInr` an integer ≥ 0 or `null`, `departAt` 24h `"HH:MM"` or
  `null`, `interests` at most 6 tags from `food|history|shopping|nature|nightlife|spiritual|cafes|culture`.
- Dates versus duration: "kal"/"aaj" say *when*, not *how long*. "weekend" = 2 days, an explicit
  "3 din"/"5 days" wins, a single A→B ride = 1 day, a sightseeing request with no length = 2.
- `womenOnlyCompanions` is `true` **only** when the user asks for women/girls-only companions or
  matches ("only women companions", "female co-passengers only"). Being a group of women is not a
  request: "hum 3 ladkiyan weekend pe jayenge" → `false`. A solo woman asking for a safe route →
  `false`.

## Adaption job

| | |
|---|---|
| Job | Adaption Invent, `indian_travel_intent_parser` |
| Job ID | `505ef2e9-3a8a-4078-8488-beb1a79d58bb` |
| Schema | matched to the app's frozen `Constraints` |
| Rows | 100 |
| Cost | 10 estimated credits |
| App quality | 6.2 / Grade C (Adaption UI metric, not parser accuracy) |
| Language summary | English, Romanian, Hindi; review for language drift before import |
| Export | Reviewed and excluded: wrapper mismatch, 5 invalid completions, and 28 out-of-scope location prompts |

The completed export is not in this repo. All 100 rows use `enhanced_prompt`/`enhanced_completion` wrappers; a read-only scan found 5 completions that did not parse as JSON and 28 prompts with locations outside the app-supported city scope. The app summary also lists Romanian among detected languages. Do not train or evaluate with this export as-is.

Do **not** import run `48652ff8-37d2-4914-a938-77335960f13e`: it was generated against an older,
simplified destination/date/accessibility schema and its rows do not match `Constraints`.

## Import

1. Export the schema-matched job (`505ef2e9-…`) to JSONL.
2. Convert each record to `{"prompt": "...", "completion": "<JSON string>"}`, where `completion` is a
   *stringified* `Constraints` object with all 15 keys and both landmark IDs `null`.
3. Validate before importing:
   `python scripts/adaption/validate_export.py data/adaption/seed_intent_dataset.jsonl`
4. Keep the holdout out of training. Rows in `holdout_eval.jsonl` must never be added to the seed
   set; the validator reports any prompt that appears in both files.

## Validate

```
python scripts/adaption/validate_export.py data/adaption/seed_intent_dataset.jsonl data/adaption/holdout_eval.jsonl
```

Exit code `0` = clean, `1` = bad rows. Bad rows are reported with file and line number; input files
are never rewritten.

## Evaluate the local parser

Start the app locally (`pnpm dev`, or `pnpm build && pnpm start -p 3200`), then:

```
python scripts/adaption/evaluate_parse_api.py --url http://localhost:3000/api/parse
```

It POSTs each holdout prompt as `{"text": "<prompt>", "city": null}`, compares the returned
`constraints` object with the ground truth, and prints per-field accuracy for all 15 fields,
exact-row accuracy (all fields match) and every mismatch. `interests` is compared as an unordered
set; strings are compared after trimming.

- `/api/parse` is rate-limited per instance — pass `--delay` (seconds) or `--limit N` on long runs.
- Exit code `1` means at least one request failed (e.g. server down), not a low score.
- This script is not part of the app runtime; it only evaluates a local endpoint you provide.
