# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today and is the source of truth.
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: the coding standards. Follow them in every change.
- `docs/STATUS.md`: what's done so far
- `docs/IMPROVE.md`: follow it at Deploy, after the review fixes and before the merge.
- `docs/changes/<branch name>/`: one folder per change, holding its `intent.md` (what the change is for) and `plan.md` (how it gets built). The MVP's are in `docs/changes/mvp/`.

Only read the folder for the current change, the one named after the branch you're on. The other folders are history: don't read them or treat them as requirements.

When a change is done, update `docs/spec.md` so it describes the product with the change in it, and update `docs/STATUS.md`. Don't write git state ("not committed yet", "pushed") into STATUS.md: the person commits, and the line goes stale at once. Where the build departs from `plan.md`, say so in that phase's STATUS row.

## Checks

- `npm run check` runs every check and fails if any fails: Prettier, ESLint (TypeScript, React Hooks and accessibility rules) and `tsc` for the frontend; `ruff format`, `ruff check` and `ty` for the backend; a complexity limit of 15 per function on both sides; gitleaks across the repo (the git-ignored `.env` is allowed); and `npm test`, where the unit and API suites fail below 80% coverage.
- `npm run check:quick` runs the same checks without the end-to-end tests.
- `npm run format` fixes the formatting.
- Run `npm run check` before calling a piece of work done, and fix what it finds without weakening a rule. If a rule doesn't suit the project, ask first.
- gitleaks must be installed and on the PATH (on Windows: `winget install Gitleaks.Gitleaks`).
- CI (`.github/workflows/ci.yml`) runs on every push: gitleaks first, then `npm run check`. On failure the Playwright report is uploaded as an artifact.

## Hooks

- Git pre-commit (lefthook, `lefthook.yml`, installed by `npm install`): formats the staged files and stages the result, then runs ESLint and ruff check on them, `tsc` and `ty` on the whole project, and gitleaks on the staged changes. No tests, so it stays quick.
- Claude Code (`.claude/settings.json`, scripts in `scripts/hooks/`): when a turn ends, `npm run check:quick` runs from the repo root (whatever folder the shell is in); if it fails, the stop is blocked once with the output so the failure gets fixed. Any edit to a `.env` file, through the file tools or a shell command, is refused.

## Tests

- `npm test` runs every suite: unit (Vitest), API (pytest) and end-to-end (Playwright, needs Chrome). It runs all three even if one fails, prints a summary, and exits non-zero if any failed.
- One suite at a time: `npm run test:unit`, `npm run test:api`, `npm run test:e2e`.
- Run `npm test` before calling a piece of work done, and fix failures until it passes.
- E2e uses its own ports (8001, 5174) and database, so it can run while `npm run dev` is running.
- Tests find elements by role, label, text or test id, never by the app's own styling classes. `frontend/src/test/selectors.test.ts` fails if a unit or e2e test does; only library classes (`recharts-`, `lucide-`) are allowed.
