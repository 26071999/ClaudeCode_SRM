# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Decisions

Settled with the user on 2026-12-08.

- **Where the toggle sits:** an icon button in the top bar, next to the search box and "Add deal".
- **How the choice is remembered:** in the browser's localStorage, with no backend or API change. The saved mode is applied before the page draws, so there is no flash of light mode on reload. Another browser starts in light mode.
- **Dark surfaces follow the brand skill exactly:** page background `#04232E`, panels and cards pure black `#000000`. The rail and the dashboard summary band stay Midnight, so they read slightly lighter than the page. Text on dark uses Sea Mist, and Sea Green and Marigold get lighter shades for text, as the brand skill says.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
