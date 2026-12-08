# Plan: dark mode

How the change in `intent.md` gets built. `docs/spec.md` already describes the product with dark mode in it (concerns 17 to 19, R8.5, "Colour tokens"); this plan is how we get there. Everything is in the frontend: no backend, API or database change, and no new dependency.

The idea in one line: split "colour names" from "colour roles". Components ask for a role (`text-ink`, `bg-panel`), `app.css` says what each role is in light and in dark, and the `data-theme="dark"` attribute on `<html>` picks the set. For a .NET reader: a WPF `ResourceDictionary` swapped at runtime, with every control bound through `DynamicResource`.

## Files that change

### New files

| File | What it holds |
|---|---|
| `frontend/src/lib/theme.ts` | `Theme = "light" \| "dark"`, the storage key `accountable-theme`, `readTheme()` (saved value, or `light` if missing, unknown or unreadable), `applyTheme(theme)` (sets or removes `data-theme` on `<html>`), `saveTheme(theme)` (writes, ignores a failure) and a small `useTheme()` hook returning the mode and a `toggle()`. |
| `frontend/src/app/ThemeToggle.tsx` | The round top-bar button: Lucide `Moon` in light mode, `Sun` in dark; label "Switch to dark mode" / "Switch to light mode" as tooltip and accessible name; `aria-pressed` true when dark. |
| `frontend/src/components/ui/Tip.tsx` | The Radix tooltip look now written inline in `Rail.tsx`, moved into one component so the rail and the toggle share it (STANDARDS: repeated looks live in small components). |
| `frontend/src/lib/theme.test.ts` | Unit tests for `theme.ts` (see Proof). |
| `frontend/src/app/ThemeToggle.test.tsx` | Unit tests for the toggle. |
| `frontend/src/styles/tokens.test.ts` | Reads `app.css` and checks every role token has a dark value and every text pair meets its contrast floor. |
| `frontend/src/styles/usage.test.ts` | Scans `frontend/src` (not tests) for things that would break the "one place" rule: `dark:` classes, hex or `rgb(` colours outside `app.css`, and `text-midnight` / `text-slate` / `bg-midnight/…` used where a role token is meant (an allow-list names the few fill uses that stay). |
| `e2e/theme.spec.ts` | End-to-end tests for the toggle, the reload and no flash (see Proof). |
| `docs/changes/dark-mode/*.png` | `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png` (success criterion 3). |

### Existing files that change

**Styles and page shell**

- `frontend/src/styles/app.css`: add the role tokens to `@theme` with their light values (`ink`, `ink-muted`, `line`, `danger`, `stage-won`, `stage-lost`, `chart-other`, `scrim`, plus a `--shadow-drag` for the floating card); add one `[data-theme="dark"]` block right after it with every dark value from the spec's table, the dark shadows and `color-scheme: dark`; base styles use `--color-ink`; Recharts text uses `--color-ink-muted`; the `flash` keyframe's end shadow uses `var(--shadow-card)`.
- `frontend/index.html`: a few lines of inline script in `<head>`, before the app script, that read `accountable-theme` inside a `try` and set `data-theme="dark"` when the value is exactly `dark`.

**Shell**

- `frontend/src/app/TopBar.tsx`: add `ThemeToggle` between the search box and "Add deal"; breadcrumb colours to `text-ink-muted` / `text-ink`.
- `frontend/src/app/Rail.tsx`: use `Tip`. Its Midnight fills stay as they are.
- `frontend/src/app/Layout.tsx`: error toast `bg-raspberry-ink` to `bg-danger`. Toasts stay Midnight.
- `frontend/src/app/GlobalSearch.tsx`: text and dropdown colours to role tokens.

**Shared parts (`frontend/src/components/ui/`)**

- `Button.tsx`, `Pill.tsx`: Delete button and "Late" pill fills to `bg-danger`; text that means body text to `text-ink`. Text on Sea Green, Marigold and Coral fills stays `text-midnight`.
- `Checkbox.tsx`, `ConfirmDialog.tsx`, `Drawer.tsx`, `DataTable.tsx`, `EmptyState.tsx`, `Field.tsx`, `Loading.tsx`, `Panel.tsx`, `Record.tsx`, `RowActions.tsx`, `SearchBox.tsx`, `TablePanel.tsx`: `text-midnight` to `text-ink`, `text-slate` to `text-ink-muted`, Sea Mist outlines to `--color-line`, overlays `bg-midnight/35` to `bg-scrim`.

**Features (`frontend/src/features/`)**

- `deals/stages.ts`: Won and Lost use `--color-stage-won` / `--color-stage-lost` (`bg-stage-won`, `bg-stage-won/18` and so on). The four open stages don't change.
- `deals/DealsPage.tsx`, `deals/DealPage.tsx`, `deals/StageShareBar.tsx`, `contacts/ContactsPage.tsx`, `contacts/ContactPage.tsx`, `organizations/OrganizationsPage.tsx`, `organizations/OrganizationPage.tsx`, `activities/ActivityForm.tsx`, `activities/ActivityIcon.tsx`, `activities/FollowUpTag.tsx`, `activities/Timeline.tsx`: text colours to role tokens.
- `pipeline/BoardSummary.tsx`, `pipeline/Column.tsx`, `pipeline/DealCard.tsx`, `pipeline/PipelinePage.tsx`: text to role tokens; the chip's Sea Mist shadow to `--color-line`; the dragged card's raw `rgb(7 59 76 / 18%)` shadow to `--shadow-drag`.
- `dashboard/ChartTooltip.tsx`, `RevenueLine.tsx`, `WonLostBars.tsx`, `IndustryPie.tsx`, `Funnel.tsx`, `FollowUps.tsx`, `RecentActivity.tsx`: axis, grid and cursor lines to `--color-line`, axis text to `--color-ink-muted`, tooltip on `bg-panel` with `text-ink`, "Other" to `--color-chart-other`, text to role tokens. `SummaryBand.tsx` stays Midnight and doesn't change.

**Tests that change**

- Unit tests that look for a colour class by name (for example a Won pill with `bg-midnight/18`), updated to the new token names. The behaviour they check doesn't change.
- `e2e/fixtures.ts`: no change expected; it already fails on any console error and any outside request, which now also covers the toggle.

**Docs**

- `docs/spec.md`: already updated for this change; touched again only if the build shows a value has to move (for example the dark "Other" colour, Risk 4).
- `docs/STATUS.md`: a row per phase.

## Order of work

Each phase ends with `npm run check:quick` passing, and the last with `npm run check`.

### Phase 0: Light-mode baseline

Before touching any code, take the reference that proves light mode doesn't move.

1. Add a temporary Playwright spec, `e2e/light-baseline.spec.ts`, that opens the dashboard, pipeline, deals table, a deal page, a contact page, the add-deal drawer and a delete dialog at 1536×960 and calls `toHaveScreenshot()` on each. It masks the summary band's date and greeting (they change with the clock) and the line chart's last-point label.
2. Run it once with `--update-snapshots` on the untouched code. The images stay on disk, not in git.

### Phase 1: Tokens and the light refactor

Light mode only; dark mode doesn't exist yet at the end of this phase.

1. `app.css`: add the role tokens with their light values (each one equal to the colour it replaces), `--shadow-drag`, and point base styles and Recharts text at them.
2. Move every component listed above from colour names to roles, file by file: body text to `ink`, secondary text to `ink-muted`, outlines and grid lines to `line`, white-on-raspberry fills to `danger`, overlays to `scrim`, Won and Lost to their stage tokens, the "Other" slice to `chart-other`.
3. Fix the unit tests that look for old class names.
4. Write `usage.test.ts` and make it pass, so nothing slipped through.
5. Run the Phase 0 baseline spec again: every screen must match with no pixel difference allowed beyond Playwright's anti-aliasing default. Any difference is a wrong role; fix it before moving on.

### Phase 2: Dark values

1. Add the `[data-theme="dark"]` block to `app.css` with every dark value from the spec, the dark shadows and `color-scheme: dark`.
2. Write `tokens.test.ts` (dark value present for every role token, contrast floors met).
3. Check by hand in Chrome, with the attribute set from the dev tools: every page, a drawer, a dialog, a toast, chart tooltips, the pie hover, native selects and date pickers, a dragged card. Fix what looks wrong in the tokens, never with a one-off class.
4. Run the dataviz validator on the dark chart palette, with `#000000` as the background, including the dark "Other" colour next to Cerulean (Risk 4). Change `--color-chart-other`'s dark value, and the spec, if it fails.

### Phase 3: The toggle and remembering the choice

1. `lib/theme.ts` and its unit tests.
2. The inline script in `index.html`.
3. `Tip.tsx`, used by `Rail.tsx` (no visible change to the rail).
4. `ThemeToggle.tsx` and its unit tests; add it to `TopBar.tsx`.
5. `e2e/theme.spec.ts`.

### Phase 4: Proof and hand-over

1. Run the Phase 0 baseline spec one last time in light mode (the toggle is the only expected difference, in the top bar; re-mask or re-take only that area), then delete the spec and its images.
2. Hands-on pass in Chrome with `npm run dev`, as a salesperson would, in both modes: every rail page, a record page of each kind, add and edit in a drawer, a delete dialog, drag on the board with the keyboard and mouse, mark a follow-up done and undo, the pie hover, a reload in dark mode, `npm run seed` while in dark mode (the mode stays). No console errors.
3. Save the four screenshots in `docs/changes/dark-mode/` at 1536×960 with the sample data freshly seeded.
4. `npm run check` (all suites). Update `docs/STATUS.md`, and `docs/spec.md` if any value moved.

## Risks

| # | Risk | How it is handled |
|---|---|---|
| 1 | The rename from colour names to roles changes something in light mode, which the intent forbids. | Every role's light value equals the old colour exactly. The Phase 0 pixel baseline is checked after Phase 1 and again at the end. `usage.test.ts` catches leftover names. |
| 2 | A `text-midnight` that sits on a Sea Green, Marigold or Coral fill gets renamed to `text-ink`, and turns Sea Mist on a bright fill in dark mode (unreadable). | Rename by meaning, not by search and replace: text on a brand fill stays `text-midnight`. The allow-list in `usage.test.ts` names those places, and the dark hands-on pass checks every button and tag. |
| 3 | The dark block doesn't win over Tailwind's `:root` tokens (same specificity), or Tailwind inlines a value so it can't change. | The dark block comes after `@theme` in the same file, so it wins on order; the tokens are not declared `@theme inline`. `tokens.test.ts` and the e2e test read a computed colour (the page background), so a broken switch fails a test. |
| 4 | The dark "Other" colour (Slate) can't be told apart from Cerulean, as happened in light mode. | Dataviz validator run in Phase 2 on black. If it fails, pick another colour that passes and is at least 3:1 on black, and update the spec. |
| 5 | Light mode flashes on reload before the app applies dark. | The inline script in `index.html` sets the attribute before the first paint. An e2e test holds back the app's script and checks the page is already dark (Proof). |
| 6 | The inline script and `theme.ts` drift apart (key name, accepted values). | Both are tiny and both accept only the exact string `dark`. A unit test reads `index.html` and checks it uses the same key as `theme.ts`. |
| 7 | `localStorage` is blocked or throws (privacy settings), crashing the app. | Every read and write is in a `try`; failure means light at start and an unsaved toggle. Unit tests make `getItem` and `setItem` throw. |
| 8 | Third-party parts don't follow the tokens: Sonner toasts, Radix tooltips and dialogs, Recharts defaults, native `<select>` lists and date pickers. | Toasts and tooltips are already styled with our classes; Recharts gets every colour from props or `app.css`; `color-scheme: dark` handles native controls. All are on the Phase 2 and Phase 4 checklists. |
| 9 | Opacity tints (`bg-stage-won/18`) behave differently once they point at a variable. | Tailwind v4 already builds them with `color-mix()` over the variable, as for the open stages today; Phase 1's pixel baseline covers the Won and Lost pills. |
| 10 | Shadows vanish on black, so panels lose their separation. | Dark shadows are black and stronger, and the black panel against the `#04232E` page separates on its own. Checked by eye in Phase 2. |
| 11 | The dark text colours meet the contrast floor on panels but not on tinted backgrounds (pills at 18%, the page under board cards). | `tokens.test.ts` checks `ink` and `ink-muted` against the page, the panel and the 18% stage tints over black; the hands-on pass checks pills and cards. |
| 12 | Existing e2e tests rely on the old look (for example the "no element has a border" check). | They run in light mode, which doesn't change; the full `npm test` in Phase 4 confirms it. |

## Proof

Maps to the intent's success criteria: 1 (`npm run check` passes), 2 (an e2e test proves the toggle works and is remembered after a reload) and 3 (screenshots saved). The suite totals before this change are 261 unit, 114 API and 22 e2e; the API suite doesn't change.

### Unit tests (Vitest)

**`lib/theme.test.ts`**

- `readTheme()` returns `light` when nothing is saved.
- `readTheme()` returns `dark` when `accountable-theme` is `dark`, and `light` when it is `light`.
- `readTheme()` returns `light` for an unknown value (`"blue"`, `""`, `"DARK"`).
- `readTheme()` returns `light` when `localStorage.getItem` throws.
- `applyTheme("dark")` sets `data-theme="dark"` on `<html>`; `applyTheme("light")` removes it.
- `saveTheme()` writes the key; when `setItem` throws, it doesn't throw.
- `index.html`'s inline script uses the same key and only turns on dark for the exact value `dark` (reads the file as text).

**`app/ThemeToggle.test.tsx`**

- In light mode the button is named "Switch to dark mode", shows the moon and has `aria-pressed="false"`.
- Clicking it sets `data-theme="dark"`, saves `dark`, and the button becomes "Switch to light mode" with the sun and `aria-pressed="true"`.
- Clicking again goes back to light and saves `light`.
- It works with the keyboard (Enter and Space).
- With `setItem` throwing, clicking still switches the mode.
- The toggle is in the top bar on every page (rendered through `renderApp` on the dashboard, a table page and a record page).

**`styles/tokens.test.ts`**

- Every role token in `@theme` (`page`, `panel`, `ink`, `ink-muted`, `line`, the four `-ink` shades, `danger`, `stage-won`, `stage-lost`, `chart-other`, `scrim`, the shadows) has a value in the `[data-theme="dark"]` block.
- The light value of every role token equals the colour it replaced (guards Risk 1 at token level).
- Dark text contrast: `ink`, `ink-muted` and the four `-ink` shades are at least 4.5:1 on `#000000` and `#04232E` (the spec's figures are 7:1 or better), and on the 18% stage tints over black.
- Light text contrast stays as in the spec (the existing ratios, now checked by test).
- White on `danger` is at least 4.5:1; Midnight on Sea Green, Marigold and Coral is at least 4.5:1.
- Dark stage colours and `chart-other` are at least 3:1 on `#000000` (non-text marks).

**`styles/usage.test.ts`**

- No `dark:` class anywhere in `frontend/src`.
- No hex or `rgb(` colour outside `styles/app.css`.
- `text-midnight`, `text-slate`, `bg-midnight/…` and `var(--color-sea-mist)` appear only on the allow-list (text on brand fills, the rail, the band, toasts).

**Existing unit tests** keep passing, with class names updated where a test looked for one (Won and Lost pills, Delete button, late pill).

### End-to-end tests (Playwright, `e2e/theme.spec.ts`)

- **Opens in light mode:** with fresh storage, `<html>` has no `data-theme`, the page background is `rgb(240, 244, 245)`, and the toggle reads "Switch to dark mode".
- **The toggle works and is remembered (success criterion 2):** click the toggle on the dashboard; `data-theme` is `dark`, the page background is `rgb(4, 35, 46)` and a panel is black. Reload: still dark, and the toggle reads "Switch to light mode". Toggle back, reload: light.
- **No flash on reload:** with dark saved, hold back the request for `/src/main.tsx` with `page.route`, reload, and check `<html>` already has `data-theme="dark"` and the dark background before the app has loaded; then let the request through.
- **Every section follows the mode:** in dark mode, visit each rail page (Dashboard, Pipeline, Deals, Contacts, Organizations), a record page, the add-deal drawer and a delete dialog; each has the dark page background and black panels, and the drawer and dialog are black.
- **The mode survives navigation and a data reset:** in dark mode, move between pages with the rail, then run the reset; still dark.
- **A bad saved value means light:** set `accountable-theme` to `"blue"` before load; the app opens in light mode with no console error.
- **No console errors** in either mode on any page (the shared fixture already fails on any).
- **Existing e2e specs** keep passing unchanged (they run in light mode).

### Other proof

- **Light mode unchanged:** the Phase 0 pixel baseline matches after Phase 1 and at the end (Risk 1). The spec and images are deleted after; the result is recorded in `docs/STATUS.md`.
- **Screenshots (success criterion 3):** `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png` in `docs/changes/dark-mode/`.
- **Hands-on pass** in both modes (Phase 4, step 2), recorded in `docs/STATUS.md`.
- **`npm run check` passes** (success criterion 1): formatting, lint, types, complexity, gitleaks, and all three suites.
