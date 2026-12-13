@AGENTS.md

## Claude Code specifics

- Read [docs/TASKS.md](docs/TASKS.md) first; work only on the task you were given (or the next unblocked one for your role) and update its status in your PR.
- Keep changes scoped to that task. Don't refactor, rename or reformat unrelated code.
- Don't touch other owners' feature folders or `src/lib/schemas/` — propose the change in the PR description instead.
- Don't write application code dated before Fri 11 Dec 2026, 18:00 IST, and never reintroduce code from earlier prototypes.
- Before finishing: run `pnpm typecheck && pnpm lint && pnpm test`, and say how you tested the fallback path.
- Don't commit or push unless asked; never commit `.env*` files.
