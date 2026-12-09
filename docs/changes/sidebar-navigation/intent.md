# Intent: sidebar navigation and layout refinement

## Problem

The current sidebar navigation needs a more polished, modern, and user-friendly experience. The expanded and collapsed states should feel smooth, soft, compact, and visually aligned with the main application pages.

The Deals page also contains unnecessary duplicate actions and breadcrumb navigation that are not required.

## Proposed outcome

Improve the application-wide sidebar navigation with a clean, modern UI that provides smooth expand/collapse interactions without unnecessarily consuming the main content area.

## Constraints

- Sidebar expand and collapse transitions should be smooth, subtle, and visually appealing.
- The expanded sidebar should have a balanced width without taking excessive space from the main content.
- The collapsed sidebar should display icons with helpful tooltips.
- Sidebar icons, labels, spacing, typography, and alignment should remain consistent.
- Main content should resize or adjust smoothly when the sidebar expands or collapses, without overlapping or breaking the layout.
- Maintain consistent sidebar behavior across all application pages and sections.
- Preserve existing navigation routes and functionality.
- The global top-level **Add Deal** button is already available across all pages. Do not create a duplicate Add Deal button inside the Deals page.
- Remove breadcrumb navigation such as `Accountable / Deals / Clinic Scheduling Suite` completely from the application.
- Do not introduce unnecessary UI elements or additional navigation features.
- Preserve the existing application design language and functionality.

## Decisions

Settled after reading the intent against `docs/spec.md`.

1. **How the sidebar expands and collapses.** Today the rail is a fixed 88px icon rail with no expand/collapse. The new sidebar has a toggle button at the bottom of the rail. Expanded is about 220px, with icon and label side by side; collapsed is about 72px, icons only, each with its full name as a tooltip. It starts expanded. The choice is saved in the browser's `localStorage`, the same way the light/dark mode is (concern 19), so it survives a reload and `npm run seed` doesn't reset it.
2. **What replaces the breadcrumb.** Nothing. The top bar keeps only the search box, the light/dark toggle and the "Add deal" button, with the search moving to the left. The headings on each page and record page say where you are. Record pages keep naming the browser tab ("Harbor Health · Accountable"). This replaces R4.6 and the "where you are" part of R8.1.
3. **Which Add deal button goes.** Only the "Add deal" button on the Deals table page. The organization page's "Add deal" (which fills in that organization) and the "+ Add deal" button in each pipeline column (which fills in the stage) stay, because they carry context the top bar button doesn't.

## Not in this change

- Redesigning the entire application UI.
- Changing existing navigation routes or page functionality.
- Adding duplicate action buttons inside individual pages.
- Introducing breadcrumb navigation anywhere in the application.
- Adding unnecessary sidebar sections or navigation features.
- Making unrelated changes to the Deals page or other modules.

## Success criteria

1. Sidebar expands and collapses smoothly without visual glitches.
2. Expanded and collapsed states are properly aligned with the main content.
3. The sidebar does not consume excessive horizontal space.
4. All navigation items remain accessible and functional in both states.
5. Tooltips appear correctly for icons in the collapsed state.
6. Main page layouts remain stable across all application sections.
7. The Deals page does not contain a duplicate Add Deal button.
8. Breadcrumb navigation is removed completely across the application.
9. Existing application functionality remains unaffected.
10. `npm run check` passes without errors.
