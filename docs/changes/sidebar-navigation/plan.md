# Plan: sidebar navigation and layout refinement

Builds the change in `intent.md`, as described in `docs/spec.md` (R3.3, R4.6, R8.1, R8.6, concerns 20 and 21, Layout > Sidebar and Top bar). Frontend only: no backend, API or database changes, so no `npm run gen:types`.

## Files that change

All paths are under `frontend/src/` unless they start with `e2e/` or `docs/`.

### Breadcrumb removal

| File | Change |
|---|---|
| `app/TopBar.tsx` | Remove the `Breadcrumb` nav, the crumb logic and the `useMatches` / `usePageTitleValue` imports. Search goes on the left; the toggle and "Add deal" stay on the right. Update the doc comment. |
| `app/routes.tsx` | Remove the `handle: { crumbs }` entries and the `crumb()` helper, which nothing else reads. |
| `lib/pageTitle.tsx` | Keep `usePageTitle` (it still sets the browser tab title). Drop the context, `PageTitleProvider` and `usePageTitleValue`, which only fed the breadcrumb. |
| `app/Layout.tsx` | Drop `PageTitleProvider`. |
| `lib/pageTitle.test.tsx` | Test only the tab title: set on mount, put back to "Accountable" on unmount. |
| `app/shell.test.tsx` | Replace the breadcrumb tests with "no breadcrumb on any page" and "a record page names the browser tab". |
| `app/ThemeToggle.test.tsx` | Find the top bar by its `header` role instead of the breadcrumb's parent. |
| `main.test.tsx` | Check the app mounts by the sidebar's `Main` nav instead of the breadcrumb. |

### Deals page Add deal button

| File | Change |
|---|---|
| `features/deals/DealsPage.tsx` | Remove the "Add deal" button from the table tools, plus the `Plus`, `Button` and `useAddDeal` imports if nothing else uses them. The search box stays. |
| `features/deals/DealsPage.test.tsx` | The "Add deal" test opens the drawer from the top bar's button. New test: the page itself has no "Add deal" button. |

### Sidebar

| File | Change |
|---|---|
| `lib/sidebar.ts` (new) | `readSidebar()` returns `expanded` or `collapsed` from `localStorage["accountable-sidebar"]`. Anything else, a missing value or a throwing `localStorage` means `expanded`. `saveSidebar(state)` writes it and swallows errors. Same shape as `lib/theme.ts`. |
| `lib/sidebar.test.ts` (new) | Unit tests for the above (see Proof). |
| `app/Rail.tsx` → `app/Sidebar.tsx` | Renamed and rebuilt. State comes from `useState(readSidebar)`. Width is 220px or 72px, with a `transition-[width] duration-200 ease-out motion-reduce:transition-none`. Top: the "A" mark, and the "Accountable" name when expanded. One link per section with the icon and full name side by side; the name is hidden when collapsed. The toggle sits at the foot. Each link keeps `aria-label` = full name in both states, so its accessible name never changes. `Tip` wraps a link only when collapsed. `aria-current="page"` on the current section, as today. |
| `app/Layout.tsx` | Replace `grid-cols-[88px_1fr]` with a flex row: the sidebar (sticky, full height, `flex-none`), then `main` (`min-w-0 flex-1`), so the page narrows and widens with the sidebar. |
| `app/shell.test.tsx` | Sidebar tests (see Proof). |
| `styles/usage.test.ts` | Its file lists name `app/Rail.tsx`: point them at `app/Sidebar.tsx`. |

### End-to-end

| File | Change |
|---|---|
| `e2e/navigation.spec.ts` | The link test checks the URL and `aria-current` instead of the breadcrumb, and runs expanded and collapsed. New tests: the collapse survives a reload, tooltips show only when collapsed, and no page shows a breadcrumb. |
| `e2e/deals.spec.ts` | The add test clicks the top bar's "Add deal" (`topBar(page)`) instead of the page's own button, and checks the page has none. |
| `e2e/theme.spec.ts` | Rename the `rail` helper to `sidebar`. The nav keeps the name `Main`, so nothing else changes. |
| `e2e/helpers.ts` | Add a `sidebar(page)` helper beside `topBar`. |

### Docs

| File | Change |
|---|---|
| `docs/STATUS.md` | One row per phase, noting anything that departs from this plan. |
| `docs/spec.md` | Already describes the finished change. Correct it only if the build has to depart from it. |
| `docs/changes/sidebar-navigation/` | Screenshots of the sidebar expanded and collapsed, in light and dark mode, on the dashboard and the pipeline. |

## Order of work

Each phase ends with `npm run check:quick` passing, and a STATUS.md row. Phase 5 runs the full `npm run check`.

### Phase 1: remove the breadcrumb

1. Strip the breadcrumb from `TopBar.tsx` and the crumb handles from `routes.tsx`.
2. Shrink `pageTitle.tsx` to the tab-title hook. Remove `PageTitleProvider` from `Layout.tsx`.
3. Update `shell.test.tsx`, `ThemeToggle.test.tsx`, `main.test.tsx` and `pageTitle.test.tsx`.
4. In `e2e/navigation.spec.ts`, drop the breadcrumb check (the sidebar tests come in phase 4).

Done when: no page has a breadcrumb, record pages still name the browser tab, and the unit suite passes.

### Phase 2: remove the Deals page Add deal button

1. Remove the button and its unused imports from `DealsPage.tsx`.
2. Update `DealsPage.test.tsx` and `e2e/deals.spec.ts`.

Done when: the Deals page shows only its search box in the table header, and adding a deal from the top bar still works. The organization page and pipeline column buttons are untouched.

### Phase 3: sidebar state

1. Write `lib/sidebar.ts` and `lib/sidebar.test.ts`, following `lib/theme.ts`.

Done when: the new tests pass. Nothing visible changes yet.

### Phase 4: the sidebar

1. Rename `Rail.tsx` to `Sidebar.tsx` and update its imports and `usage.test.ts`.
2. Build the expanded and collapsed layouts, the toggle and the current-section mark, to the sizes in spec > Layout > Sidebar.
3. Switch `Layout.tsx` to the flex row.
4. Add the width transition, the label fade and reduce motion.
5. Add the unit tests in `shell.test.tsx` and the e2e tests in `navigation.spec.ts`. Rename the helper in `theme.spec.ts`.
6. Check it by eye in the browser (`npm run dev`), at 1280px and wider, in light and dark mode: dashboard, pipeline, each table and each record page. Toggle several times on each page, and watch the charts and the board.

Done when: everything in the Proof section passes, and the eye check finds no jumps, clipping or overlap.

### Phase 5: finish

1. Full `npm run check` (includes `npm test` with e2e).
2. Take the screenshots into `docs/changes/sidebar-navigation/`.
3. Update `docs/STATUS.md`. Correct `docs/spec.md` wherever the build departed from it.

## Risks

| Risk | What could go wrong | How we handle it |
|---|---|---|
| Charts redraw during the slide | Recharts' `ResponsiveContainer` re-measures on every frame of the 200ms width change, so the dashboard charts and the pipeline could stutter. | Check by eye in phase 4. If it stutters, give `ResponsiveContainer` a short `debounce` so it redraws once at the end. Note it in STATUS.md. |
| Labels spill or wrap while moving | At widths between 72 and 220px, "Organizations" or "Accountable" can wrap onto two lines or show outside the sidebar. | `whitespace-nowrap` on labels and `overflow-hidden` on the sidebar. Labels fade out faster than the sidebar closes. |
| `overflow-hidden` clips the focus ring | The Cerulean focus ring sits outside each link and would be cut off at the sidebar's edge. | Draw the ring inside the link (`ring-inset`), or leave room for it with inner padding. Check with Tab in both states. |
| Icons jump when collapsing | If the icons are centred in one state and left-aligned in the other, they slide sideways. | Keep the same left padding in both states, so the icon's x position never changes. Only the label and width change. |
| Tooltip left open by a toggle | A Radix tooltip open on a link (or the toggle) when the state changes can stay on screen or point at the wrong spot. | `Tip` wraps links only when collapsed, so expanding unmounts it. The toggle's own tip closes on click (Radix default). Check by eye. |
| Accessible names change with state | If a link's name became just its icon when collapsed, screen readers and the tests would lose it. | Every link keeps `aria-label` with its full name in both states. Tests find links by name in both states. |
| `localStorage` blocked | Reading or saving could throw and break the app shell. | Same `try/catch` as `theme.ts`, tested. |
| A weak "no Add deal button" test | `DealsPage.test.tsx` picks `.at(-1)` of the "Add deal" buttons, which still passes with the page's button gone. | The new test counts buttons outside the top bar and expects none. |
| Breaking a test that relied on the breadcrumb | Several unit tests and `e2e/navigation.spec.ts` find the top bar through the breadcrumb. | Phase 1 moves them to the `header` role, the `topBar` helper and the sidebar's `Main` nav, before the sidebar work starts. |
| Less room at 1280px | The expanded sidebar is 220px against today's 88px, so the page has 132px less. | Spec says the dashboard grid fits and the pipeline scrolls sideways as before. Checked by eye in phase 4; users can also collapse it. |

## Proof

### Unit tests (Vitest)

`lib/sidebar.test.ts`
- With nothing saved, `readSidebar()` returns `expanded`.
- With `collapsed` saved, it returns `collapsed`; with `expanded`, `expanded`.
- An unknown value (`"wide"`, empty string) returns `expanded`.
- A `localStorage` whose `getItem` throws returns `expanded`.
- `saveSidebar("collapsed")` writes `accountable-sidebar` = `collapsed`.
- `saveSidebar` with a throwing `setItem` doesn't throw.

`app/shell.test.tsx`
- The sidebar links to all five sections by full name, each going to the right path.
- The current section has `aria-current="page"` and no other link does, on a list page and on a record page (`/deals/1` marks Deals).
- It starts expanded: names on screen, the toggle is named "Collapse sidebar" with `aria-expanded="true"`.
- Clicking the toggle collapses it: names hidden, the toggle is named "Expand sidebar" with `aria-expanded="false"`, and `collapsed` is saved.
- Collapsed, hovering or focusing a link shows a tooltip with its full name. Expanded, no tooltip shows.
- With `collapsed` saved, it opens collapsed on first render.
- Links keep their full names as accessible names when collapsed, and still navigate.
- No page has a `Breadcrumb` nav (dashboard, a list page, a record page, not-found).
- A record page names the browser tab (`Harbor Health · Accountable`) and puts it back to `Accountable` when you leave.
- The top bar's "Add deal" opens the deal drawer from any page (already there; kept).

`lib/pageTitle.test.tsx`
- Sets the tab title from the record name and puts it back on unmount.

`features/deals/DealsPage.test.tsx`
- The Deals page has no "Add deal" button outside the top bar.
- The top bar's "Add deal" adds a deal and it shows in the table.

`app/ThemeToggle.test.tsx`, `main.test.tsx`
- Same checks as before, finding the top bar and app root without the breadcrumb.

`styles/usage.test.ts`
- Still passes with `app/Sidebar.tsx`: no `dark:` variants, raw colours or misused colour names in it.

### End-to-end tests (Playwright)

`e2e/navigation.spec.ts`
- Each sidebar link opens its page and is the only one marked current, with the sidebar expanded.
- The same with the sidebar collapsed.
- Collapse it, reload: still collapsed. Expand it, reload: expanded.
- Collapsed, hovering a link shows its name in a tooltip. Expanded, no tooltip.
- The sidebar is about 220px wide expanded and 72px collapsed, and `main` starts right where the sidebar ends in both states (checked by bounding boxes after the transition), so nothing overlaps.
- No page (dashboard, pipeline, each table, a record page, not-found) shows a breadcrumb.
- The top bar's "Add deal" opens the drawer from every page (already there; kept).

`e2e/deals.spec.ts`
- The Deals page has no "Add deal" button of its own. Adding a deal through the top bar's button works, and it survives a reload.

`e2e/pipeline.spec.ts`, `e2e/organizations.spec.ts`
- Unchanged: a column's "+ Add deal" and the organization page's "Add deal" still work.

`e2e/theme.spec.ts`
- Unchanged checks with the `sidebar` helper. The sidebar stays Midnight in dark mode.

All specs
- No console errors on any page (the existing check), now also after toggling the sidebar.

### By eye

In `npm run dev`, at 1280px and wider, in light and dark mode: toggle the sidebar several times on the dashboard, pipeline, each table and each record page. Look for smooth movement, no wrapping or clipped labels, icons that don't jump, charts and board that end at the right width, visible focus rings when tabbing, and no console errors. The screenshots in phase 5 record the result.
