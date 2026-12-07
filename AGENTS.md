# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today and is the source of truth.
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: the coding standards. Follow them in every change.
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: one folder per change, holding its `intent.md` (what the change is for) and `plan.md` (how it gets built). The MVP's are in `docs/changes/mvp/`.

Only read the folder for the current change, the one named after the branch you're on. The other folders are history: don't read them or treat them as requirements.

When a change is done, update `docs/spec.md` so it describes the product with the change in it, and update `docs/STATUS.md`.

## Tests

- `npm test` runs every suite: unit (Vitest), API (pytest) and end-to-end (Playwright, needs Chrome). It runs all three even if one fails, prints a summary, and exits non-zero if any failed.
- One suite at a time: `npm run test:unit`, `npm run test:api`, `npm run test:e2e`.
- Run `npm test` before calling a piece of work done, and fix failures until it passes.
- E2e uses its own ports (8001, 5174) and database, so it can run while `npm run dev` is running.
