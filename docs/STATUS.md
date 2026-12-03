# Status

## How to run

Not yet: the build hasn't started. Once it has, the commands will be `npm run dev` (start the app), `npm test` (run all tests) and `npm run seed` (reset to sample data), as set in `docs/TECH_STACK.md`.

## Current stage

Planning done. Next: build the MVP.

## Progress log

Newest first.

| Date | Stage | What happened |
|---|---|---|
| 2026-12-03 | Styling switched to Tailwind | Frontend styling is now Tailwind CSS v4 (via `@tailwindcss/vite`) in place of plain CSS and CSS Modules. Brand tokens became `@theme` variables in `frontend/src/styles/app.css` (`--color-sea-green` gives `bg-sea-green` and so on). Updated `docs/spec.md` (tokens, type, layout, frontend libraries, build order) and `docs/TECH_STACK.md`. |
| 2026-12-03 | Spec concerns decided | Concerns 1 to 7 agreed: the brand skill wins, Won stays Midnight, `$48,200` money format, no `npm start` wrapper, end-to-end tests in Chrome only, the funnel definition stands. `docs/TECH_STACK.md` now records the fonts, the first-run install steps, the ports and Chrome-only testing. |
| 2026-12-03 | Spec reviewed | `docs/spec.md` checked against `intent.md` and the brand skill. Fixed the stage Lost colour mismatch (Slate, not Sea Mist). Added concerns 12 to 15: stage and probability changed in one edit, follow-ups shown without a 14-day cut-off, where a deal lands after a form stage change, separate test ports. Brand contrast ratios re-checked. Concern 1 (brand skill vs indigo/coral in `intent.md`) still needs your call. |
| 2026-12-03 | Intent clarified | Interview filled the gaps in `docs/intent.md`: brand (indigo and coral), stage probabilities (20/40/60/80/100/0), delete rules, required fields, activity links, close date on Won/Lost, 12-month dashboard charts. |
| Before 2026-12-03 | Planning | `docs/intent.md` and `docs/TECH_STACK.md` written. |
