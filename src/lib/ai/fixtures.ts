import "server-only";
import { createHash } from "node:crypto";
import { Constraints, type ParseRequest, type ParseResponse } from "@/lib/schemas";
import fixtures from "../../../data/fixtures/parse.json";

function promptKey(text: string) {
  const normalized = text.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
  return createHash("sha256").update(normalized).digest("hex");
}

// Replay only the parsed intent. The planner and scorer recompute every value
// from the submitted constraints, including edits made after parsing.
const prompts = new Map(fixtures.map(({ text, constraints }) =>
  [promptKey(text), Constraints.parse(constraints)] as const,
));

export function parseFixture({ text, city }: ParseRequest): ParseResponse | null {
  const constraints = prompts.get(promptKey(text));
  if (!constraints || (city && city !== constraints.city)) return null;
  return { constraints, source: "fixture", provider: null };
}
