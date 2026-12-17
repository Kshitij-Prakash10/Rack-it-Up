# Building SmartJourney AI with OxCode

[OxCode](https://www.oxcode.ai/) is an AI coding agent (VS Code / Open VSX extension and CLI) made in India. It plans, edits code, runs tests and debugs. It is a **development tool**: it runs on the developer's machine and doesn't ship inside the app, so the deployed site, its styling and its behaviour are unchanged by using it.

## What's set up in this repo

| Path | What it does |
|---|---|
| `.oxcode/skills/smartjourney-rules/SKILL.md` | Project skill with the house rules (don't change styling, keep all six languages, LLM never does arithmetic, run checks before finishing). OxCode loads workspace skills from `.oxcode/skills/`. |
| `.oxcode-memory/project.md` | Project memory note: what the app is, stack, where things live, how to check work. |
| `AGENTS.md` | The full operating manual; it already applies to OxCode. |

`.oxcode/scratch/` (OxCode's temporary files) is git-ignored.

## Install and sign in

**VS Code / Cursor / VSCodium:** install "OxCode - AI Software Engineer" from the VS Code Marketplace or [Open VSX](https://open-vsx.org/extension/oxloai/oxcode-ai), open the OxCode panel and sign in with Google.

**Terminal:**

```bash
npm install -g oxcode-ai   # Node.js 18+
cd SmartJourney-AI
oxcode                     # first run asks you to sign in
```

## Using it on this project

1. Open the repo folder and start OxCode.
2. Turn on the `smartjourney-rules` skill (OxCode → "Skills and Plugins"; automatic skill selection is off by default) so it follows the house rules.
3. Give it one task from [docs/TASKS.md](TASKS.md) at a time, for example:
   - "Add Vitest cases for `src/features/transport` fare edge cases. Don't change any UI."
   - "`/debug` why `pnpm build` warns about X."
   - "`/security` review `src/app/api/auth/**`."
4. Review its diff, run `pnpm typecheck && pnpm lint && pnpm test && pnpm build`, and open a PR as usual.

## Credits

OxCode is credited in the README tech stack. No API key or environment variable is needed for the app; OxCode is used only while developing.
