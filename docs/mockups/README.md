# Mockups

Three looks for the dashboard and the pipeline, following `docs/spec.md` and the brand skill. They all use the same sample data (`shared/data.js`, with today fixed at 3 Dec 2026), so the numbers match across them. Open any `.html` file in a browser. Each `.png` beside it is a 1536px-wide screenshot.

| Folder | Look |
|---|---|
| `a-classic/` | Closest to the spec: 240px Midnight sidebar, white tiles, the spec's dashboard grid, columns in the page colour on a white board. Shows one card being dragged and its drop slot. |
| `b-bright/` | Floating white sidebar, colour-filled headline tiles, follow-ups and pipeline-by-stage in a right column. Pipeline columns are white panels with tinted headers, and late cards are tinted Raspberry. Breaks the spec's Midnight sidebar. |
| `c-band/` | Narrow Midnight icon rail and a Midnight summary band holding the tiles. Pipeline by stage is one stacked bar with figures under it, and the same bar sits above the board. Shows keyboard focus on a card. |
| **`d-final/`** | **Chosen.** C's look, made clickable, plus a "revenue won by industry" pie chart. This is the reference for the build (see `docs/spec.md`, Layout). |

## Mockup D: what you can click

Start at `d-final/dashboard.html`.

- The rail moves between Dashboard and Pipeline. Deals, Contacts and Orgs show a "not part of this mockup" message.
- Tiles, stage-bar parts and deal names open the board at the right column or card.
- Hover the pie (or its legend) and the line and bar charts for figures.
- Tick a follow-up to mark it done (with Undo).
- On the board: drag cards between and within columns, or use the keyboard (Space, arrows, Space). Search filters cards. "Add deal" opens a form with checks.
- Changes are saved in the browser, so the dashboard follows the board. "Reset data" in the rail puts the sample data back.

`dashboard-hover.png` and `pipeline-add-deal.png` show a hover and the add-deal form.

## Notes

These are static HTML and CSS, not Tailwind. The class and token names follow the spec, so they carry over.

Once the project's `npm install` has run (it brings in `@playwright/test`), run these from the repo root. Both use the installed Google Chrome.

- `node docs/mockups/shoot.mjs docs/mockups` retakes the screenshots.
- `node docs/mockups/check-d.mjs` clicks through mockup D and checks the numbers change as they should (22 checks).
