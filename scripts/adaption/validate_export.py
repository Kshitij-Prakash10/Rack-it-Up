#!/usr/bin/env python3
"""Validate Adaption JSONL files against SmartJourney's frozen Constraints contract.

Usage:
    python scripts/adaption/validate_export.py data/adaption/seed_intent_dataset.jsonl
    python scripts/adaption/validate_export.py data/adaption/seed_intent_dataset.jsonl \
        data/adaption/holdout_eval.jsonl

Per row it checks the JSONL envelope (exactly {"prompt", "completion"}), the prompt
(non-empty text, at most 500 characters like POST /api/parse), and the completion
(a JSON *string* holding exactly the Constraints fields from
src/lib/schemas/constraints.ts, with the right types, ranges and enums). Both
landmark ID fields must stay null because the app resolves IDs in code.

When more than one file is passed, a prompt that appears in two files is reported:
the holdout must never leak into the seed set.

Read-only: input files are never rewritten. Bad rows are reported with their line
number. Exit code 0 = clean, 1 = bad rows.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

# Mirrors src/lib/schemas/constraints.ts (frozen). Keep the order of that file.
CONSTRAINTS_FIELDS = (
    "city",
    "originText",
    "destinationText",
    "originLandmarkId",
    "destinationLandmarkId",
    "days",
    "budgetInr",
    "partySize",
    "departAt",
    "timeSlot",
    "preference",
    "safety",
    "language",
    "interests",
    "womenOnlyCompanions",
)
TOP_LEVEL_FIELDS = {"prompt", "completion"}

ENUMS = {
    "city": ("bengaluru", "delhi"),
    "timeSlot": ("early_morning", "morning_peak", "midday", "evening_peak", "night", "late_night"),
    "preference": ("balanced", "cheapest", "fastest", "greenest", "safest"),
    "safety": ("standard", "high"),
    "language": ("en", "hi", "hinglish"),
}
# src/features/planner/parse.ts documents this tag bank for the prompt.
DOCUMENTED_INTERESTS = {"food", "history", "shopping", "nature", "nightlife", "spiritual", "cafes", "culture"}

HHMM_RE = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
PROMPT_MAX = 500
DAYS_RANGE = (1, 7)
PARTY_RANGE = (1, 6)
BUDGET_MIN = 0
INTERESTS_MAX = 6


def _is_int(value: object) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _check_completion(value: object) -> tuple[list[str], list[str]]:
    """Return (errors, warnings) for one parsed completion object."""
    errors: list[str] = []
    warnings: list[str] = []
    if not isinstance(value, dict):
        return ["completion is not a JSON object"], warnings

    missing = [f for f in CONSTRAINTS_FIELDS if f not in value]
    extra = sorted(k for k in value if k not in CONSTRAINTS_FIELDS)
    if missing:
        errors.append(f"completion is missing field(s): {', '.join(missing)}")
    if extra:
        errors.append(f"completion has unexpected field(s): {', '.join(extra)}")

    for field in ("originText", "destinationText"):
        if field in value and value[field] is not None and not isinstance(value[field], str):
            errors.append(f"{field} must be a string or null, got {type(value[field]).__name__}")

    for field in ("originLandmarkId", "destinationLandmarkId"):
        if field in value and value[field] is not None:
            errors.append(f"{field} must be null (the app resolves landmark IDs in code)")

    if "days" in value:
        days = value["days"]
        if not _is_int(days):
            errors.append(f"days must be an integer, got {type(days).__name__}")
        elif not DAYS_RANGE[0] <= days <= DAYS_RANGE[1]:
            errors.append(f"days must be {DAYS_RANGE[0]}..{DAYS_RANGE[1]}, got {days}")

    if "budgetInr" in value:
        budget = value["budgetInr"]
        if budget is not None:
            if not _is_int(budget):
                errors.append(f"budgetInr must be an integer or null, got {type(budget).__name__}")
            elif budget < BUDGET_MIN:
                errors.append(f"budgetInr must be >= {BUDGET_MIN}, got {budget}")

    if "partySize" in value:
        party = value["partySize"]
        if not _is_int(party):
            errors.append(f"partySize must be an integer, got {type(party).__name__}")
        elif not PARTY_RANGE[0] <= party <= PARTY_RANGE[1]:
            errors.append(f"partySize must be {PARTY_RANGE[0]}..{PARTY_RANGE[1]}, got {party}")

    if "departAt" in value:
        depart_at = value["departAt"]
        if depart_at is not None and (not isinstance(depart_at, str) or not HHMM_RE.match(depart_at)):
            errors.append(f"departAt must be a 24h \"HH:MM\" string or null, got {depart_at!r}")

    for field, allowed in ENUMS.items():
        if field not in value:
            continue
        item = value[field]
        if field == "timeSlot" and item is None:
            continue
        if not isinstance(item, str) or item not in allowed:
            errors.append(f"{field} must be one of {list(allowed)}, got {item!r}")

    if "interests" in value:
        interests = value["interests"]
        if not isinstance(interests, list):
            errors.append(f"interests must be an array, got {type(interests).__name__}")
        else:
            if len(interests) > INTERESTS_MAX:
                errors.append(f"interests must hold at most {INTERESTS_MAX} tags, got {len(interests)}")
            for tag in interests:
                if not isinstance(tag, str) or not tag.strip():
                    errors.append(f"interests must hold non-empty strings, got {tag!r}")
                elif tag != tag.strip().lower():
                    errors.append(f"interests tags must be lowercase and trimmed, got {tag!r}")
                elif tag not in DOCUMENTED_INTERESTS:
                    warnings.append(f"interest tag {tag!r} is outside the documented tag bank")

    if "womenOnlyCompanions" in value and not isinstance(value["womenOnlyCompanions"], bool):
        errors.append(
            f"womenOnlyCompanions must be a boolean, got {type(value['womenOnlyCompanions']).__name__}"
        )

    return errors, warnings


def _validate_row(label: str, lineno: int, raw: str) -> tuple[list[str], list[str], str | None]:
    """Return (errors, warnings, prompt) for one JSONL line."""
    errors: list[str] = []
    warnings: list[str] = []
    try:
        row = json.loads(raw)
    except json.JSONDecodeError as exc:
        return [f"{label}:{lineno}: invalid JSON ({exc.msg} at column {exc.colno})"], warnings, None

    if not isinstance(row, dict):
        return [f"{label}:{lineno}: row is not a JSON object"], warnings, None

    keys = set(row)
    if keys != TOP_LEVEL_FIELDS:
        missing = sorted(TOP_LEVEL_FIELDS - keys)
        extra = sorted(keys - TOP_LEVEL_FIELDS)
        if missing:
            errors.append(f"{label}:{lineno}: row is missing key(s): {', '.join(missing)}")
        if extra:
            errors.append(f"{label}:{lineno}: row has unexpected key(s): {', '.join(extra)}")

    prompt = row.get("prompt")
    if not isinstance(prompt, str):
        errors.append(f"{label}:{lineno}: prompt must be a string")
        prompt = None
    elif not prompt.strip():
        errors.append(f"{label}:{lineno}: prompt is empty")
    elif len(prompt) > PROMPT_MAX:
        errors.append(f"{label}:{lineno}: prompt is {len(prompt)} characters (limit {PROMPT_MAX})")

    completion = row.get("completion")
    if not isinstance(completion, str):
        errors.append(f"{label}:{lineno}: completion must be a JSON string, got {type(completion).__name__}")
        return errors, warnings, prompt

    try:
        parsed = json.loads(completion)
    except json.JSONDecodeError as exc:
        errors.append(f"{label}:{lineno}: completion is not valid JSON ({exc.msg} at column {exc.colno})")
        return errors, warnings, prompt

    completion_errors, completion_warnings = _check_completion(parsed)
    errors.extend(f"{label}:{lineno}: {message}" for message in completion_errors)
    warnings.extend(f"{label}:{lineno}: {message}" for message in completion_warnings)
    return errors, warnings, prompt


def main(argv: list[str] | None = None) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except (OSError, ValueError):
            pass

    parser = argparse.ArgumentParser(description="Validate Adaption JSONL exports (read-only).")
    parser.add_argument("files", nargs="+", help="JSONL files, e.g. data/adaption/seed_intent_dataset.jsonl")
    args = parser.parse_args(argv)

    errors: list[str] = []
    warnings: list[str] = []
    seen: dict[str, str] = {}
    total_rows = 0
    bad_rows = 0

    for name in args.files:
        path = Path(name)
        label = path.name
        if not path.is_file():
            errors.append(f"{name}: file not found")
            continue
        lines = path.read_text(encoding="utf-8").splitlines()
        file_rows = 0
        file_bad = 0
        for lineno, raw in enumerate(lines, start=1):
            if not raw.strip():
                errors.append(f"{label}:{lineno}: blank line")
                file_bad += 1
                continue
            file_rows += 1
            row_errors, row_warnings, prompt = _validate_row(label, lineno, raw)
            errors.extend(row_errors)
            warnings.extend(row_warnings)
            if row_errors:
                file_bad += 1
            if prompt is not None:
                first = seen.get(prompt)
                if first is None:
                    seen[prompt] = f"{label}:{lineno}"
                else:
                    errors.append(f"{label}:{lineno}: duplicate prompt (first seen at {first})")
                    file_bad += 1
        total_rows += file_rows
        bad_rows += file_bad
        print(f"{name}: {file_rows} row(s), {file_bad} bad")

    for warning in warnings:
        print(f"warning: {warning}")
    for error in errors:
        print(f"error: {error}")

    print(f"\nchecked {total_rows} row(s) in {len(args.files)} file(s): {bad_rows} bad, {len(errors)} error(s)")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
