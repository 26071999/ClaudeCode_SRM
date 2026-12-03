# Status

## How to run

Not yet: the build hasn't started. Once it has, the commands will be `npm run dev` (start the app), `npm test` (run all tests) and `npm run seed` (reset to sample data), as set in `docs/TECH_STACK.md`.

## Current stage

Planning and design done. The final design is mockup D (`docs/mockups/d-final/`). Next: build the MVP, following the build order in `docs/spec.md`.

## Progress log

Newest first.

| Date | Stage | What happened |
|---|---|---|
| 2026-12-03 | Design approved | Mockup D approved as the final design. |
| 2026-12-03 | Design chosen | Mockup C picked. Feedback: the screens must link up like the real app, and the dashboard needs a pie chart. Built mockup D (`docs/mockups/d-final/`): working rail navigation, clickable tiles and stage bar, chart tooltips, a "revenue won by industry" donut, drag and drop and keyboard moves that update totals, add-deal form, follow-ups that can be marked done, all kept in step between the two pages. 22 Playwright click-through checks pass with no console errors. `docs/spec.md` updated: design decision, concern 16 (what the pie shows), R5.4, R6.4, new R6.9 (pie) and R6.10 (clickable dashboard), Layout rewritten for the icon rail and band, API and tests. Next: build the MVP. |
| 2026-12-03 | Mockups | Three dashboard and pipeline mockups in `docs/mockups/` (A: close to the spec, B: bright tiles and light sidebar, C: Midnight band and icon rail), each with Playwright screenshots. Shared sample data keeps the numbers the same in all three. Next: pick one before building the frontend. |
| 2026-12-03 | Styling switched to Tailwind | Frontend styling is now Tailwind CSS v4 (via `@tailwindcss/vite`) in place of plain CSS and CSS Modules. Brand tokens became `@theme` variables in `frontend/src/styles/app.css` (`--color-sea-green` gives `bg-sea-green` and so on). Updated `docs/spec.md` (tokens, type, layout, frontend libraries, build order) and `docs/TECH_STACK.md`. |
| 2026-12-03 | Spec concerns decided | Concerns 1 to 7 agreed: the brand skill wins, Won stays Midnight, `$48,200` money format, no `npm start` wrapper, end-to-end tests in Chrome only, the funnel definition stands. `docs/TECH_STACK.md` now records the fonts, the first-run install steps, the ports and Chrome-only testing. |
| 2026-12-03 | Spec reviewed | `docs/spec.md` checked against `intent.md` and the brand skill. Fixed the stage Lost colour mismatch (Slate, not Sea Mist). Added concerns 12 to 15: stage and probability changed in one edit, follow-ups shown without a 14-day cut-off, where a deal lands after a form stage change, separate test ports. Brand contrast ratios re-checked. Concern 1 (brand skill vs indigo/coral in `intent.md`) still needs your call. |
| 2026-12-03 | Intent clarified | Interview filled the gaps in `docs/intent.md`: brand (indigo and coral), stage probabilities (20/40/60/80/100/0), delete rules, required fields, activity links, close date on Won/Lost, 12-month dashboard charts. |
| Before 2026-12-03 | Planning | `docs/intent.md` and `docs/TECH_STACK.md` written. |
