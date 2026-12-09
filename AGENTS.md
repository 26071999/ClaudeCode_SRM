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
- CI (`.github/workflows/ci.yml`) runs on every push: gitleaks first, then `npm run check:quick`. It leaves out the end-to-end tests, so run `npm run check` locally to cover them.

## Hooks

- Git pre-commit (lefthook, `lefthook.yml`, installed by `npm install`): formats the staged files and stages the result, then runs ESLint and ruff check on them, `tsc` and `ty` on the whole project, and gitleaks on the staged changes. No tests, so it stays quick.
- Claude Code (`.claude/settings.json`, scripts in `scripts/hooks/`): when a turn ends, `npm run check:quick` runs from the repo root (whatever folder the shell is in); if it fails, the stop is blocked once with the output so the failure gets fixed. If it passes and the branch has changed since the last review (files that differ from `master`, fingerprinted in `.git/claude-review-stamp.json`), the stop is blocked once to run the `reviewer` subagent, plus `ui-check` when non-test files under `frontend/src/` changed; the findings go to the person and nothing is fixed unless they ask. Delete the stamp file to force a fresh review. Any edit to a `.env` file, through the file tools or a shell command, is refused.

## Subagents

Project subagents live in `.claude/agents/`. Both run on Sonnet and only report; neither changes code or commits. Their hooks use `onFailure: block`, so if a guard script itself fails, the tool call is refused.

- `reviewer`: reviews the branch's changes against `docs/REVIEW.md` and reports findings by severity. A PreToolUse hook in its frontmatter (`scripts/hooks/agent-guard-reviewer-readonly.mjs`) enforces read-only: Bash runs only allowlisted read commands (`git diff`/`log`/`show`/`status`/..., `grep`, `rg`, `cat`, `head`, `sed -n`, `find`, ...), with no redirects, `--output`, `sed -i` or `find -delete`, and no tool may touch a `.env` file.
- `ui-check`: opens each page of the running app (`npm run dev`) with the Playwright MCP server, screenshots it into `.playwright-mcp/` (git-ignored), and reports anything off-brand (brand skill) or broken (`docs/spec.md`). A PreToolUse hook in its frontmatter (`scripts/hooks/agent-guard-playwright-folder.mjs`) keeps screenshots inside `.playwright-mcp/` and refuses typing, uploads, drags, running code, Enter, clicks on save or delete style buttons, and `browser_evaluate` code that writes. The click check goes by the button's name, so it is a strong guard, not a perfect one.

## Tests

- `npm test` runs every suite: unit (Vitest), API (pytest) and end-to-end (Playwright, needs Chrome). It runs all three even if one fails, prints a summary, and exits non-zero if any failed.
- One suite at a time: `npm run test:unit`, `npm run test:api`, `npm run test:e2e`.
- Run `npm test` before calling a piece of work done, and fix failures until it passes.
- E2e uses its own ports (8001, 5174) and database, so it can run while `npm run dev` is running.
- Tests find elements by role, label, text or test id, never by the app's own styling classes. `frontend/src/test/selectors.test.ts` fails if a unit or e2e test does; only library classes (`recharts-`, `lucide-`) are allowed.
