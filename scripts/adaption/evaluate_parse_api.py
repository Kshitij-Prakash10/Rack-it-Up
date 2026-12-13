#!/usr/bin/env python3
"""Score a running SmartJourney `/api/parse` against the Adaption holdout set.

Usage (with the app already running locally, e.g. `pnpm dev`):
    python scripts/adaption/evaluate_parse_api.py
    python scripts/adaption/evaluate_parse_api.py \
        --url http://localhost:3200/api/parse --holdout data/adaption/holdout_eval.jsonl

Reads `data/adaption/holdout_eval.jsonl` ({"prompt", "completion"} rows where the
completion is a JSON string holding the frozen Constraints object), POSTs each
prompt as {"text": prompt, "city": null} to the configured URL, and compares the
returned `constraints` field by field with the ground truth.

Reports per-field accuracy plus exact-row accuracy (a row counts as exact only when
all 15 fields match). `interests` is compared as an unordered set of lowercase tags
because tag order carries no meaning; strings are compared after trimming.

This is an offline evaluation harness: it is not imported by the app, never runs in
a user request, and only talks to the URL you pass. It sends synthetic prompts only.

Exit code 0 = the run completed, 1 = at least one request failed (so a dead server
does not look like a low score), 2 = the holdout file is unusable.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.error
import urllib.request
from collections import Counter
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
DEFAULT_HOLDOUT = "data/adaption/holdout_eval.jsonl"
DEFAULT_URL = "http://localhost:3000/api/parse"
PROMPT_WIDTH = 64
_MISSING = object()


def _load_holdout(path: Path) -> list[tuple[int, str, dict]]:
    rows: list[tuple[int, str, dict]] = []
    for lineno, raw in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
        if not raw.strip():
            continue
        row = json.loads(raw)
        prompt = row["prompt"]
        completion = json.loads(row["completion"])
        rows.append((lineno, prompt, completion))
    return rows


def _normalise(field: str, value: object) -> object:
    if value is _MISSING:
        return _MISSING
    if field == "interests":
        if not isinstance(value, list) or not all(isinstance(tag, str) for tag in value):
            return _MISSING
        return sorted(tag.strip().lower() for tag in value)
    if isinstance(value, str):
        return value.strip()
    return value


def _matches(field: str, expected: object, actual: object) -> bool:
    left = _normalise(field, expected)
    right = _normalise(field, actual)
    if left is _MISSING or right is _MISSING:
        return False
    if isinstance(left, bool) or isinstance(right, bool):
        return isinstance(left, bool) and isinstance(right, bool) and left is right
    if isinstance(left, (int, float)) and isinstance(right, (int, float)):
        return left == right
    if type(left) is not type(right):
        return False
    return left == right


def _post(url: str, prompt: str, timeout: float) -> dict:
    body = json.dumps({"text": prompt, "city": None}).encode("utf-8")
    request = urllib.request.Request(
        url,
        data=body,
        headers={"content-type": "application/json", "accept": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=timeout) as response:
        payload = json.loads(response.read().decode("utf-8"))
    if not isinstance(payload, dict) or not isinstance(payload.get("constraints"), dict):
        raise ValueError("response has no constraints object")
    return payload


def main(argv: list[str] | None = None) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except (OSError, ValueError):
            pass

    parser = argparse.ArgumentParser(description="Per-field and exact-row accuracy for /api/parse.")
    parser.add_argument("--url", default=DEFAULT_URL, help=f"parse endpoint (default {DEFAULT_URL})")
    parser.add_argument("--holdout", default=DEFAULT_HOLDOUT, help=f"JSONL file (default {DEFAULT_HOLDOUT})")
    parser.add_argument("--timeout", type=float, default=30.0, help="per-request timeout in seconds (default 30)")
    parser.add_argument("--delay", type=float, default=0.0, help="seconds to wait between requests (default 0)")
    parser.add_argument("--limit", type=int, default=0, help="evaluate only the first N rows (default all)")
    args = parser.parse_args(argv)

    path = Path(args.holdout)
    if not path.is_file():
        print(f"error: holdout file not found: {path}", file=sys.stderr)
        return 2
    try:
        rows = _load_holdout(path)
    except (json.JSONDecodeError, KeyError, TypeError) as exc:
        print(f"error: cannot read {path}: {exc}", file=sys.stderr)
        print("hint: run scripts/adaption/validate_export.py first", file=sys.stderr)
        return 2
    if args.limit > 0:
        rows = rows[: args.limit]
    if not rows:
        print(f"error: no rows in {path}", file=sys.stderr)
        return 2

    hits = Counter({field: 0 for field in CONSTRAINTS_FIELDS})
    exact_rows = 0
    request_errors = 0
    sources: Counter[str] = Counter()
    failures: list[tuple[int, str, list[str]]] = []

    print(f"Holdout: {path} ({len(rows)} rows)")
    print(f"Target:  {args.url}\n")

    for index, (lineno, prompt, expected) in enumerate(rows):
        if index and args.delay > 0:
            time.sleep(args.delay)
        try:
            payload = _post(args.url, prompt, args.timeout)
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError, OSError) as exc:
            request_errors += 1
            failures.append((lineno, prompt, [f"request failed: {exc}"]))
            continue

        constraints = payload["constraints"]
        sources[str(payload.get("source"))] += 1
        mismatches: list[str] = []
        for field in CONSTRAINTS_FIELDS:
            actual = constraints.get(field, _MISSING)
            if _matches(field, expected.get(field), actual):
                hits[field] += 1
            else:
                shown = "<missing>" if actual is _MISSING else json.dumps(actual, ensure_ascii=False)
                mismatches.append(f"{field}: expected {json.dumps(expected.get(field), ensure_ascii=False)}, got {shown}")
        if mismatches:
            failures.append((lineno, prompt, mismatches))
        else:
            exact_rows += 1

    scored = len(rows) - request_errors
    print("Field accuracy")
    for field in CONSTRAINTS_FIELDS:
        percent = (100.0 * hits[field] / scored) if scored else 0.0
        print(f"  {field:<22} {hits[field]:>3}/{scored:<3} {percent:5.1f}%")

    exact_percent = (100.0 * exact_rows / scored) if scored else 0.0
    print(f"\nExact rows: {exact_rows}/{scored}  {exact_percent:.1f}%")
    if sources:
        print("Sources: " + ", ".join(f"{name}={count}" for name, count in sorted(sources.items())))
    if request_errors:
        print(f"Request errors: {request_errors}")

    if failures:
        print("\nMismatches")
        for lineno, prompt, details in failures:
            label = prompt if len(prompt) <= PROMPT_WIDTH else prompt[: PROMPT_WIDTH - 1] + "…"
            print(f"  row {lineno}  {label}")
            for detail in details:
                print(f"    - {detail}")

    return 1 if request_errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
