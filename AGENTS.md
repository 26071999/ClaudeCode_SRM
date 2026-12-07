# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Tests

- `npm test` runs every suite: unit (Vitest), API (pytest) and end-to-end (Playwright, needs Chrome). It runs all three even if one fails, prints a summary, and exits non-zero if any failed.
- One suite at a time: `npm run test:unit`, `npm run test:api`, `npm run test:e2e`.
- Run `npm test` before calling a piece of work done, and fix failures until it passes.
- E2e uses its own ports (8001, 5174) and database, so it can run while `npm run dev` is running.
