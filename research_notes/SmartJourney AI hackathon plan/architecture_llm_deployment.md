# SmartJourney AI: Architecture, LLM Structured Output, and Deployment for a 48-hour Hackathon

Method note: this session's network policy blocked direct page fetches of ai.google.dev, vercel.com and supabase.com (DNS refused). All facts below come from web-search result snippets of the cited pages, including official docs where they were indexed. Free-tier numbers are the most volatile facts here. Re-check them in the provider consoles (Google AI Studio rate-limit view, Groq console limits page, OpenRouter key endpoint) on the day of the build. Research date: 2026-12-11.

## 1. LLM structured output: which provider is the best free or cheap reliable option?

### Takeaway
All major providers now support schema-constrained JSON output: Gemini (`responseJsonSchema` / Zod via SDK), OpenAI (Structured Outputs, `strict: true`, `responses.parse` with Zod), Anthropic (`output_config.format`, GA), and Groq (`json_schema` strict mode on supported models). But Gemini's free tier for Flash models has reportedly shrunk to about 20 requests/day, which is too few for a team developing and demoing for 48 hours. Recommendation: use the Vercel AI SDK (`generateText` + `Output.object` with a Zod schema) so the provider is a one-line swap. Use Gemini Flash-Lite (free) or Groq (free) for development. Put about $5–10 of paid credit on one provider (Gemini Tier 1 with billing, or OpenAI small model) for demo day. Always validate with Zod and keep a cached fallback.

### Cited Findings
**Gemini**
- The Gemini structured-output docs say the Google GenAI SDKs let you define schemas with Zod (JS) and Pydantic (Python), in addition to raw JSON Schema in REST. The JS example converts Zod to JSON Schema and validates the response with `parse`. The Go example uses `ResponseJsonSchema`. — [Gemini structured outputs](https://ai.google.dev/gemini-api/docs/structured-output)
- A newer "Interactions API" variant of the docs shows `response_format` with `gemini-3-flash-preview`. Doc examples use inconsistent model IDs (`gemini-3-flash-preview`, `gemini-3.x-flash`), so confirm the current model ID before coding. — [Gemini structured outputs (generate-content)](https://ai.google.dev/gemini-api/docs/generate-content/structured-output); [Interactions structured output](https://ai.google.dev/gemini-api/docs/interactions/structured-output)
- Google's official rate-limit page ties limits to the project's usage tier (Free, then Tier 1 once billing is linked). Limits are per project, not per API key, and exact per-model numbers "can be viewed in Google AI Studio" rather than being published in a table. — [Gemini rate limits](https://ai.google.dev/gemini-api/docs/rate-limits); [developersdigest summary](https://www.developersdigest.tech/rate-limits/google)
- Third-party reports from Sept–Nov 2026 say free Flash models allow about 20 RPD and 5 RPM, Flash-Lite about 500 RPD and 15 RPM, and Pro models 0 on the free tier. Older 2025/early-2026 articles cite 1,500 RPD for Flash, which is likely outdated. — [aiplug.work measured limits](https://aiplug.work/en/blog/gemini-free-tier-limits); [imisofts](https://imisofts.com/blog/gemini-api-free-tier-limits/); [infro.io read 26 Nov 2026](https://infro.io/blog/gemini-api-rate-limits-and-free-tier-by-model-read-26-nov-2026); [aifreeapi per-tier](https://www.aifreeapi.com/en/posts/gemini-api-rate-limits-per-tier). These contradict older sources such as [tokenmix (1,500 RPD claim)](https://tokenmix.ai/blog/gemini-api-free-tier-limits).
- A December 2026 news report says Google raised paid-tier limits for one model, and free-tier limits stayed unchanged. — [The New Stack](https://thenewstack.io/gemini-decisions-limit-triples/)
- An unverified third-party blog claims Gemini 2.5 models shut down on October 16, 2026. — [activepieces](https://www.activepieces.com/blog/gemini-api-rate-limits-for-every-tier-in-2026.md)

**OpenAI**
- Structured Outputs constrains completed, non-refusal output to the supplied JSON Schema. Apps must still handle refusals, incomplete responses and API errors, and validate business rules the schema can't express. — [OpenAI Structured Outputs guide](https://developers.openai.com/api/docs/guides/structured-outputs)
- The guide shows passing a Zod schema to `openai.responses.parse`, and `text.format: { type: "json_schema", strict: true }` for the Responses API. Chat Completions examples import `zodResponseFormat` from `openai/helpers/zod`. — [OpenAI Structured Outputs guide](https://developers.openai.com/docs/guides/structured-outputs?api-mode=responses)
- Strict mode requires `additionalProperties: false` on all objects and every property listed as `required`. Optional fields must be nullable instead. — [openai-oxide source (secondary)](https://docs.rs/crate/openai-oxide/0.15.0/source/src/parsing.rs); [AI SDK troubleshooting: use `.nullable()` not `.nullish()` with OpenAI](https://app.unpkg.com/ai@7.0.40/files/docs/03-ai-sdk-core/10-generating-structured-data.mdx)
- A 2024 community thread reports "invalid schema" errors with nested Zod objects when strict rules aren't met. — [OpenAI community](https://community.openai.com/t/structured-outputs-invalid-schema-for-response-format-extra-required-key-supplied-openai-zod-dont-work-together-for-nested-structures/989579)
- No search result showed an OpenAI free API tier. Treat OpenAI as pay-as-you-go. (No source; see Gaps.)

**Anthropic Claude**
- Structured outputs are listed as generally available. JSON outputs are configured through `output_config.format`, and can be combined with strict tool use in the same request. Every object must set `additionalProperties: false`. — [Claude structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs); [Deno example](https://docs.deno.com/examples/anthropic_structured_output/)
- Older docs used the beta `output_format` parameter with header `structured-outputs-2025-11-13`. This conflicts with the current `output_config.format` style, so match the SDK version. — [docs.claude.com (older)](https://docs.claude.com/en/docs/build-with-claude/structured-outputs)
- On Bedrock, structured outputs plus citations returns a 400 error. — [AWS Bedrock structured output](https://docs.aws.amazon.com/bedrock/latest/userguide/structured-output.html)

**Groq / OpenRouter (free options)**
- Groq's `json_schema` response format has a strict mode (constrained decoding) and a default best-effort mode that may return valid JSON not matching the schema. Streaming and tool use are not supported together with Structured Outputs. It is available only on listed supported models. — [Groq structured outputs](https://console.groq.com/docs/structured-outputs)
- Groq limits are per organization and per model. Exact numbers are shown in the console. Third-party figures (~30 RPM, ~1,000 RPD on many models) are unconfirmed, and one blog claims a cut on Dec 14, 2026 that could not be verified. — [Groq rate limits](https://console.groq.com/docs/rate-limits); [activepieces Groq](https://www.activepieces.com/blog/groq-free-tier-daily-request-limits-2026-guide.md)
- OpenRouter `:free` models allow 20 requests/minute. The daily cap is 50 requests/day, or 1,000/day once the account has bought at least 10 credits (all-time). — [OpenRouter limits](https://openrouter.ai/docs/api-reference/limits.md); [OpenRouter FAQ](https://openrouter.ai/docs/faq.md)

**Abstraction layer**
- In AI SDK v6/v7, `generateObject`/`streamObject` are deprecated. The recommended call is `generateText`/`streamText` with `output: Output.object({ schema: z.object({...}) })`, which also validates the result. — [AI SDK structured data docs (ai@7.0.40)](https://app.unpkg.com/ai@7.0.40/files/docs/03-ai-sdk-core/10-generating-structured-data.mdx); [AI SDK generateObject reference](https://sdk.vercel.ai/docs/reference/ai-sdk-core/generate-object)
- By default, `@ai-sdk/google` converts schemas to an OpenAPI subset. An open PR (vercel/ai #18325) would add `useResponseJsonSchema` to send full JSON Schema (unions, records, recursion). Not confirmed as shipped. — [vercel/ai PR #18325](https://github.com/vercel/ai/pull/18325)

### Inferences
- Concrete pick: **Vercel AI SDK + Zod schemas in `packages/shared` or `src/lib/schemas`**, with a provider chain: primary is Gemini Flash (Tier 1 paid, cents per demo) or Groq strict-mode model. Fallback 1 is another provider. Fallback 2 is a cached or pre-generated itinerary JSON. A ~20 RPD free Flash quota would be used up by one developer in an hour, so do not rely on Gemini free Flash for the demo.
- Keep itinerary schemas **flat and simple**: no unions or recursion, all fields required, nullable instead of optional, enums for transport mode and time slot. This works across Gemini's OpenAPI subset, OpenAI strict mode and Claude.
- Pattern: `try { generate with schema → zod.safeParse → business checks (day count == requested, sum(costs) ≤ budget×1.1) } catch → one retry with the validation error appended to the prompt → fallback provider → cached JSON`. Set a timeout (e.g., `AbortSignal.timeout(20000)`) per call.
- Transport Companion: the **rule-based scorer** computes the ranking deterministically in TypeScript. The LLM only writes a 1–2 sentence "reason" from the scorer's numbers. If the LLM fails, use a templated sentence ("Metro is cheapest and avoids peak traffic"). This makes the feature demo-proof.
- Budget/cost math (totals, per-day sums) should be recomputed in code, not trusted from the LLM.

### Gaps
- Exact current Gemini free-tier RPM/RPD per model: Google no longer publishes a table, and third-party numbers conflict. Check AI Studio.
- Current exact Gemini model IDs (doc examples are inconsistent).
- Whether OpenAI offers any free API credits in Dec 2026: no source found.
- Current Groq free-tier numbers and which Groq models support strict mode: console-only.
- Pricing per token for Gemini Flash / OpenAI small models in Dec 2026: not retrieved.

## 2. Embeddings for Companion Matcher; pgvector vs in-memory

### Takeaway
For under 100 profiles, compute embeddings once at seed time (or on profile create), store them as a JSON array alongside the profile, and do cosine similarity in memory in TypeScript. pgvector is unnecessary at this scale. Use a hybrid score: hard filters (destination, overlapping dates, gender preference), then a weighted sum of interest cosine similarity and budget proximity. Have the LLM write the "why you match" explanation only for the top 3.

### Cited Findings
- `gemini-embedding-001` is GA in the Gemini API with free and paid tiers. Paid pricing is $0.15 per 1M input tokens. — [Google Developers Blog](https://developers.googleblog.com/en/gemini-embedding-available-gemini-api/)
- Default dimension is 3072. `output_dimensionality` lets you shrink it, with 3072/1536/768 recommended and little quality loss. Max input is 2048 tokens, and it supports 100+ languages. — [Vertex AI text embeddings](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/embeddings/get-text-embeddings); [Vercel AI Gateway model page](https://vercel.com/ai-gateway/models/google/gemini-embedding-001)
- In-process option: `Xenova/all-MiniLM-L6-v2` is an ONNX build of sentence-transformers all-MiniLM-L6-v2 for Transformers.js (`@huggingface/transformers`). It is used via `pipeline('feature-extraction', ...)` with `{ pooling: 'mean', normalize: true }` (pooling defaults to 'none'). Output is 384 dimensions, and it runs locally in Node. — [HF model card](https://huggingface.co/Xenova/all-MiniLM-L6-v2); [Promptfoo transformers provider](https://www.promptfoo.dev/docs/providers/transformers/)
- One user reported that Transformers.js embeddings differ from Python sentence-transformers due to default quantized weights. — [HF forum](https://discuss.huggingface.co/t/different-embeddings-when-using-sentence-transformers-and-transformers-js/73345)

### Inferences
- **Recommended:** pre-compute embeddings for the 30–60 seeded profiles with a script (`scripts/embed-seed.ts`) and commit them to `data/profiles.json`. At request time, embed only the querying user's interests string, using one API call or local MiniLM. If embedding fails, fall back to Jaccard overlap on interest tags. This needs no vector DB, and its latency is negligible for 100 vectors.
- Transformers.js inside a Vercel function adds model download and cold-start weight (tens of MB). Prefer the Gemini embedding API, or run MiniLM only in the seed script. This is an inference; deploy size was not measured.
- Suggested score: `score = 0.5*cos(interests) + 0.25*dateOverlapRatio + 0.15*(1 - |budgetA-budgetB|/max) + 0.10*styleMatch`, after hard filters (same destination city, date overlap ≥1 day, gender/women-only preference honored, age band). This score is explainable, and the LLM explanation can cite the components.
- An alternative to embeddings is to pass candidate profiles to the LLM and ask for ranked matches with explanations. That is simpler but costs more quota and is less deterministic. Use it only for the explanation step.

### Gaps
- The Gemini embedding free-tier quota (RPM/RPD) was not found.
- OpenAI text-embedding-3-small current price was not retrieved in this session.

## 3. Architecture: single Next.js on Vercel vs Next.js + FastAPI on Render/Railway

### Takeaway
Use a **single Next.js (App Router, TypeScript, Tailwind) app with route handlers, deployed on Vercel Hobby**. The 300-second function limit under Fluid compute is plenty for LLM calls. One repo, one deploy and one language (TS + Zod shared between client and server) minimizes integration risk. Avoid a separate FastAPI backend on Render free: it spins down after 15 minutes idle and takes about a minute to wake, which is a classic demo-day failure.

### Cited Findings
- Vercel Hobby with Fluid compute: default and maximum function duration are both 300 s. Pro/Enterprise can go up to 30 minutes. — [Vercel function limits](https://vercel.com/docs/functions/limitations); [Vercel changelog: higher defaults with Fluid compute](https://vercel.com/changelog/higher-defaults-and-limits-for-vercel-functions-running-fluid-compute); [Fluid compute docs](https://vercel.com/docs/concepts/functions/fluid-compute)
- `maxDuration` can be set per function up to 300 s on Hobby. — [Vercel duration config](https://vercel.com/docs/functions/configuring-functions/duration); [AI SDK "timeout on Vercel"](https://ai-sdk.dev/docs/troubleshooting/timeout-on-vercel.md)
- Edge runtime functions must begin responding within 25 s, then can stream up to 300 s. — [Vercel edge limits](https://vercel.com/docs/functions/edge-functions/limitations)
- Render Free web services spin down after 15 minutes without inbound traffic. The first request after that takes about one minute to wake, per Render docs (community reports 30 s–2 min). Free services get 750 instance-hours/month, and local filesystem changes are lost on spin-down. Render staff discourage keep-alive pinging. — [Render: do apps sleep](https://render.com/articles/do-render-apps-sleep-or-have-cold-starts); [Render community](https://community.render.com/t/do-web-services-on-a-free-tier-go-to-sleep-after-some-time-inactive/3303); [DEV: backend downtime during a demo](https://dev.to/arranstrange/backend-downtime-during-a-demo-5ff9)

### Inferences
- Pros of single Next.js: shared Zod types, no CORS setup, API keys in Vercel env vars (server-only, no `NEXT_PUBLIC_` prefix), preview deploys per branch so each teammate gets a URL, and streaming via AI SDK `streamText` if desired.
- Cons: Python-only libs (sentence-transformers) are unavailable. These are unnecessary here because the scorer is simple TS and embeddings come from an API.
- Use FastAPI only if the team is Python-strong **and** you pay or keep the service warm. If you do, set `export const maxDuration = 60` on Next routes anyway and deploy the Python service early.
- Use the Node.js runtime (not Edge) for route handlers so the 300 s limit applies and full SDKs work. Non-streaming JSON itinerary calls typically finish well under 60 s (inference, not measured).
- For the itinerary, a non-streaming structured call plus a skeleton loader is simpler and safer than streaming partial objects. Stream only the Transport Companion "reason" text if you want visible liveness.

### Gaps
- Vercel Hobby invocation/bandwidth monthly quotas were not retrieved (direct fetch blocked). They are unlikely to matter for a hackathon.
- Railway's current free/trial terms were not researched.

## 4. Database: Supabase vs Firebase vs JSON seed files

### Takeaway
Minimal recommendation: **JSON seed files in the repo** (`data/destinations.json`, `data/transport-fares.json`, `data/profiles.json` with precomputed embeddings) as the source of truth, read on the server. Add Supabase (Postgres + optional Auth) only if the demo must show live sign-up and new-profile persistence. If you do, remember that free projects pause after about a week of inactivity, so create the project at hackathon start and touch it before judging.

### Cited Findings
- A Supabase Free project is paused if it lacks sufficient database activity over the past week. Paid plans never pause. A warning email arrives about a week ahead, and paused projects can be restored within 90 days. — [Supabase project pausing](https://supabase.com/docs/guides/platform/free-project-pausing); [Supabase KB](https://supabase.com/kb/faqs/platform/free-project-pausing)
- Free-tier database storage is listed as 0.5 GB (third-party, checked Sept 2026). Free has no automatic backups (Pro keeps 7 days). — [DEV: Supabase free tier 2026](https://dev.to/mahdi_benrhouma_fe1c6005/supabase-free-tier-limits-in-2026-what-you-actually-get-and-when-you-will-hit-them-4mhe); [Supabase pricing](https://supabase.com/pricing)

### Inferences
- Vercel's filesystem is read-only/ephemeral at runtime, so new user profiles created during the demo need a DB. Supabase table `profiles` with a `jsonb` or `float8[]` embedding column is enough, and pgvector is not needed for under 100 rows.
- Firebase offers no advantage here, since the team would lose SQL and Postgres familiarity. JSON plus optional Supabase is the lowest-risk combination.
- Demo hack: merge seeded JSON profiles with any DB rows at read time. If the DB is unreachable, fall back to seed-only.

### Gaps
- Exact Supabase free-plan MAU/egress numbers and number of free projects were not verified (pricing page fetch blocked).
- Firebase Spark plan limits were not researched.

## 5. Map UI: react-leaflet vs MapLibre GL in Next.js

### Takeaway
Use **react-leaflet with OpenStreetMap tiles**. It is simpler, needs no API key and is well documented for this use case. Load it client-only: put a `'use client'` wrapper component that calls `next/dynamic(() => import('./MapInner'), { ssr: false })`, because `ssr: false` is not allowed in Server Components. Never import `leaflet` from any server-executed file.

### Cited Findings
- Leaflet accesses `window` at import time, so it causes "window is not defined" under SSR. The fix is `next/dynamic` with `ssr: false`. In App Router, `dynamic(..., { ssr:false })` errors in a Server Component and must live in a Client Component. A static import of the library elsewhere in server code still breaks. — [OpenReplay: window is not defined](https://blog.openreplay.com/window-is-not-defined-ssr/); [Eric Burel, Medium](https://medium.com/@eric.burel/how-to-get-rid-of-window-is-not-defined-and-hydration-mismatch-errors-in-next-js-567cc51b4a17)
- The community-confirmed pattern is in react-leaflet issues. A guide also wraps MapContainer/TileLayer individually. — [react-leaflet #1087](https://www.github.com/PaulLeCam/react-leaflet/issues/1087); [DEV: react-leaflet with Next.js](https://dev.to/placekit/making-react-leaflet-work-with-nextjs-493i)
- A recent Next.js 16 + Leaflet open-source starter kit exists. — [DEV: Google Maps clone with Next.js 16 + Leaflet](https://dev.to/wellywahyudi/i-built-a-google-maps-clone-using-nextjs-16-leaflet-now-its-an-open-source-starter-kit-9n5)

### Inferences
- Also import `leaflet/dist/leaflet.css` and fix default marker icon paths, a common gotcha (not sourced in this session).
- MapLibre GL is better for vector tiles and 3D but needs a style/tile source. It is overkill for itinerary pins and route polylines.
- The map is a "nice to have". Build it last and keep the itinerary list view usable without it.

### Gaps
- Official react-leaflet/Next.js docs were not fetched. Sources are blogs and GitHub issues.
- OSM tile-usage policy limits for demo traffic were not checked.

## 6. Reliability patterns for demo day

### Takeaway
Assume the LLM will fail or be rate-limited on stage. Ship a `DEMO_MODE` path that returns pre-generated, schema-valid responses for 3 scripted prompts. Put a timeout plus provider fallback on every AI route, keep keys server-side, and add `/api/health`.

### Cited Findings
- Free-tier limits are low and can change without notice (Gemini Flash ~20 RPD per third-party measurement, OpenRouter 50/day without credits). — [aiplug.work](https://aiplug.work/en/blog/gemini-free-tier-limits); [OpenRouter limits](https://openrouter.ai/docs/api-reference/limits.md)
- Gemini limits are per project, not per key, so multiple keys in one project don't add quota. — [Gemini rate limits](https://ai.google.dev/gemini-api/docs/rate-limits); [activepieces](https://www.activepieces.com/blog/gemini-api-rate-limits-for-every-tier-in-2026.md)
- OpenAI notes that apps must handle refusals and incomplete responses even with Structured Outputs. — [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs)
- Render cold starts have caused real demo failures. — [DEV: backend downtime during a demo](https://dev.to/arranstrange/backend-downtime-during-a-demo-5ff9)

### Inferences (concrete checklist)
- `lib/ai/cache.ts`: hash of (feature, normalized prompt) maps to a JSON fixture in `data/fixtures/`. On demo day, the 3 scripted prompts ("3 days in Jaipur under ₹10k for 2 students", "Andheri to BKC at 6pm", "Goa Dec 20–24 budget ₹8k, beaches + music") hit fixtures instantly. Also write every successful live response to an in-memory LRU.
- Each AI call: `AbortSignal.timeout(15–20s)`, 1 retry on 429/5xx with backoff honoring `Retry-After`, then the fallback provider, then the fixture. Surface a small "offline mode" badge instead of an error.
- Keys only in server env vars (`GEMINI_API_KEY`, `GROQ_API_KEY`), never prefixed `NEXT_PUBLIC_`. All LLM calls run in route handlers or server actions. Add basic per-IP rate limiting on public AI routes so judges or bots can't drain quota.
- `/api/health` returns `{ ok, provider, demoMode, commit }` and checks env-var presence without calling the LLM.
- Seed data: 30–60 realistic profiles (fictional names), fare tables for metro/bus/auto/cab per city (Delhi, Mumbai, Bengaluru), and CO2 factors per mode, all in JSON.
- Deploy to production by hour ~6 with a hello-world plus health route. Freeze `main` about 4 hours before judging, and demo from the production URL with a local `npm run dev` as backup.
- Use paid Tier 1 billing (a few dollars) on the primary provider for the final 12 hours.

### Gaps
- No primary source benchmarked typical latency of structured itinerary generation per provider.

## 7. Repo structure and conventions for parallel AI agents and humans

### Takeaway
Use one Next.js repo with **feature-sliced modules** (`src/features/planner`, `src/features/transport`, `src/features/matcher`), with one owner (human or agent) per folder. Add a **shared contracts file** (`src/lib/schemas/*.ts` Zod schemas plus inferred types), frozen in the first 2 hours and changed only via a short PR. Put an **AGENTS.md** at the root as the cross-tool instruction file, with a `CLAUDE.md` that imports it via `@AGENTS.md`.

### Cited Findings
- AGENTS.md is an open Markdown format for briefing coding agents. OpenAI released it in Aug 2025, and it was donated to the Agentic AI Foundation under the Linux Foundation in Dec 2025. It is read by Codex, Cursor, Copilot, Gemini CLI, Windsurf, Zed, Aider and others, and is used by 60k+ projects. — [agents.md](https://agents.md/); [InfoQ](https://infoq.com/news/2025/08/agents-md/)
- Claude Code reads CLAUDE.md, and newer reports say it falls back to AGENTS.md only when no CLAUDE.md exists. A CLAUDE.md can include `@AGENTS.md`. The common pattern is shared instructions in AGENTS.md and Claude-only ones in CLAUDE.md. — [InfoWorld](https://infoworld.com/article/4224410/claude-code-now-also-accepts-instructions-in-openais-agents-md-format.html); [DevOps.com](https://devops.com/claude-code-adds-agents-md-fallback-cutting-instruction-file-sprawl/); [eesel.ai](https://www.eesel.ai/blog/claude-code-agents-md)

### Inferences (proposed layout)
```
app/
  (pages) planner/ transport/ companions/ page.tsx
  api/plan/route.ts  api/transport/route.ts  api/match/route.ts  api/health/route.ts
src/
  features/planner/     (prompt builder, post-validation, UI components)
  features/transport/   (scorer.ts pure fn + tests, reason.ts LLM)
  features/matcher/     (filters.ts, score.ts, explain.ts)
  lib/schemas/          (itinerary.ts, transport.ts, profile.ts: Zod, single source of truth)
  lib/ai/               (client.ts provider chain, cache.ts, fixtures loader)
  components/ui/        (shared Tailwind/shadcn components, owned by one person)
data/                   (seed JSON + fixtures)
scripts/embed-seed.ts
AGENTS.md  CLAUDE.md (@AGENTS.md)
```
- AGENTS.md contents: stack and commands (`pnpm dev/lint/test/typecheck`), "only edit files in your feature folder", "never change `src/lib/schemas` without an announced PR", "LLM calls only through `lib/ai/client.ts`", "no secrets in client code", "every API route returns fixture on failure", definition of done (typecheck + lint + route works in DEMO_MODE).
- Workflow: short-lived branches per feature, Vercel preview per PR, merge to `main` frequently. Agents work in separate git worktrees on separate feature folders. Route handlers are thin and call feature functions, so `app/api/*` rarely conflicts.
- Pure functions (transport scorer, match score) get a few Vitest unit tests. These are the cheapest way for agents to self-verify.

### Gaps
- No authoritative source on multi-agent hackathon conflict rates; the above is practitioner judgment.

## 8. Safety and privacy for the Companion Matcher

### Takeaway
Build only cheap, visible safety features: first name plus college or city only (no phone or exact location), approximate area instead of GPS, in-app "connect request" instead of exposing contact info, a women-only matching toggle enforced as a hard filter, and a report/block button (can write to a table or log). Mention but don't build: verified college-email (OTP to `.ac.in`/`.edu`) sign-in, ID verification, moderation queue, meet-in-public guidance, and DPDP Act compliance.

### Cited Findings
- No sources were gathered in this session specifically on companion-matching safety patterns or India's DPDP Act requirements. (Search budget was spent on core stack questions.)

### Inferences
- Hard filters (gender preference, age band 18+, same destination/dates) should be enforced in code before similarity scoring, so the LLM never sees or ranks ineligible profiles.
- Send the LLM only non-identifying fields (interests, budget band, travel style, date range) when generating match explanations. Don't send names, colleges or photos (data minimization).
- Show only an approximate meeting area (city/neighborhood) and never live location. Default profiles to not discoverable until the user opts in.
- Seed profiles must be clearly fictional. Say so in the UI ("demo data").
- Pitch slide: "Safety roadmap: college-email verification, report → review within 24h, block, women-only mode, no contact sharing until both accept."

### Gaps
- India DPDP Act 2023/Rules obligations for a student app: not researched here.
- Evidence on which safety features reduce harm in travel-companion apps: not researched.
