# Plan: building the Accountable MVP

This plan turns `docs/spec.md` (requirements R1 to R8, concerns 1 to 16) into work we can build and check. `docs/intent.md` says what we are building, and the spec says how. The look follows mockup D in `docs/mockups/d-final/`. No code is written yet.

Code is grouped by business area, with layers inside each area (spec, "Repository layout"): `backend/accountable/crm/` beside a small shared core, and `frontend/src/features/` beside shared `components/ui/` and `lib/`. Later areas (for example invoicing) sit beside `crm/` and get their own `features/` folders. Every spec ID is traced to a phase and a test in the Traceability section at the end.

## Files that change

Everything is new except four existing docs. Paths are from the repo root.

### Existing files that change

| File | Change |
|---|---|
| `docs/intent.md` | Rewrite the "Look and feel" section to match the brand skill: Sea Green and the other brand colours, Instrument fonts, `#F0F4F5` background. Spec concern 1 asks for this, so the two docs stop contradicting each other. |
| `docs/STATUS.md` | Add a log row after each phase. At the end, add how to run the app: install Node and uv once, then `npm install`, `npm run dev`, `npm run seed` and `npm test`. |
| `.gitignore` (new) | Ignore `node_modules/`, `.venv/`, `backend/data/*.db`, `e2e/.data/`, `test-results/`, `playwright-report/`, `frontend/dist/` and `__pycache__/`. |
| `README.md` | No change. It is the course's own guide (TECH_STACK.md says to leave it). |

### Root and shared

| File | Purpose |
|---|---|
| `package.json` | npm workspaces (`["frontend"]`) and the `dev`, `predev`, `seed`, `test` and `gen:types` scripts. Dev dependencies: `concurrently` and `@playwright/test`. |
| `package-lock.json` | Created by `npm install`. |
| `pyproject.toml`, `uv.lock` | The Python 3.12 project, with `accountable` set up as an installable package from `backend/accountable`, so `uv run` and pytest import it the same way everywhere with no path settings. Dependencies: FastAPI, uvicorn, SQLAlchemy and Pydantic. Dev dependencies: pytest and httpx. |
| `.python-version` | `3.12`, so `uv` picks the right Python. |
| `shared/rule-cases.json` | Cases for the late and expected-revenue rules, read by both pytest and Vitest (Risk 2). |

### Backend core (`backend/accountable/`)

Shared by every business area. The core never imports from an area.

| File | Purpose |
|---|---|
| `__init__.py` | Package marker. |
| `main.py` | `create_app()`: builds the FastAPI app, includes each area's routers under `/api`, and on startup creates the tables and seeds them if empty (R1.3). `app = create_app()` for uvicorn. |
| `settings.py` | Reads `ACCOUNTABLE_DB_PATH` once and turns it into a database URL. Later the Supabase URL goes here. |
| `db.py` | Engine from settings, shared `metadata`, the `connect` event that runs `PRAGMA foreign_keys=ON` only for SQLite, and `get_connection()`. |
| `clock.py` | `today()` and `now()` in one place, so tests can fix the date (Risk 1). |
| `seed.py` | `python -m accountable.seed [--reset]`: drops and recreates the tables, then loads each area's sample data (R1.5). |
| `export_openapi.py` | Writes `create_app().openapi()` to a file for `npm run gen:types`. |

### Backend CRM area (`backend/accountable/crm/`)

| File | Purpose |
|---|---|
| `tables.py` | The five `Table` objects on the shared metadata, with foreign keys and the "contact or deal" check constraint. |
| `rules.py` | Stage list and order, default probabilities, `is_late`, `expected_revenue`, cents and dollars conversion (R2.1, R2.4, R2.5). |
| `schemas.py` | Pydantic models for every CRM request and response, with the field checks from R2.10. |
| `services/organizations.py` | CRUD, list with contact and open-deal counts and open value, delete impact, delete (R2.6). |
| `services/contacts.py` | CRUD, status filter, delete impact, delete with the shared-activity rule (R2.7). |
| `services/deals.py` | CRUD, stage-change rules (R2.2, R2.3), `move` with position renumbering, delete impact, delete (R2.8). |
| `services/activities.py` | Create, update, delete, `done` toggle, with the "contact or deal" rule. |
| `services/timeline.py` | Merges activities and stage events, newest first (R4.4). |
| `services/dashboard.py` | Tiles, 12-month series, pipeline by stage, funnel, industry pie, follow-ups, recent activity (R6). Month grouping is done in Python, not with SQLite date functions. |
| `routers/organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py` | Thin HTTP layer over the services. 404 for missing records. |
| `sample_data.py` | The sample data, relative to `clock.today()` (R7). |

### Backend tests (`backend/tests/`)

| File | Purpose |
|---|---|
| `conftest.py` | A fresh temporary database per test, an app from `create_app()`, a fixed "today", a `TestClient`, and small builders for records. |
| `test_openapi.py`, `test_seed.py` | Core checks. See Proof. |
| `crm/test_*.py` | See Proof. |

`backend/data/.gitkeep` keeps the data folder; the database file is git-ignored.

### Frontend (`frontend/`)

`components/ui/` and `lib/` never import from `features/`. A feature can use `ui/`, `lib/` and another feature's hooks.

| File | Purpose |
|---|---|
| `package.json` | React, React Router, TanStack Query and Table, Recharts, dnd-kit, React Hook Form, Zod, Radix UI, Sonner, Lucide, date-fns, Tailwind v4, `clsx`, `tailwind-merge`, the three `@fontsource` packages, `openapi-fetch`; dev: `openapi-typescript`, Vitest and Testing Library. |
| `vite.config.ts` | React and `@tailwindcss/vite` plugins. Listens on `127.0.0.1` and `localhost`. Proxies `/api` to the port in `ACCOUNTABLE_API_PORT` (default 8000; 8001 for e2e). Holds the Vitest settings. |
| `tsconfig.json`, `index.html` | Standard Vite and TypeScript setup. |
| `openapi.json` | The exported backend schema, committed so type changes show in diffs. |
| `src/main.tsx` | Entry point. |
| `src/app/` | `App.tsx`, `routes.tsx` (the eight routes), `Layout.tsx`, `Rail.tsx`, `TopBar.tsx`, `queryClient.ts`, and the Sonner toaster. |
| `src/styles/app.css` | `@import "tailwindcss"`, the `@theme` block with every brand token, font imports, base styles. |
| `src/lib/` | `cn.ts`, `format.ts` (money and dates), `api.ts` (the `openapi-fetch` client plus turning 422 bodies into per-field errors), `api-types.ts` (generated, not edited by hand). |
| `src/components/ui/` | `Button`, `Panel`, `Pill`, `Money`, `Field`, `SearchBox`, `EmptyState`, `Drawer`, `ConfirmDialog`, `DataTable` (TanStack Table with search, sort and empty state). |
| `src/features/organizations/` | `OrganizationsPage`, `OrganizationPage`, `OrganizationForm`, `hooks.ts`. |
| `src/features/contacts/` | `ContactsPage` (with status filter), `ContactPage`, `ContactForm`, `StatusPill`, `hooks.ts`. |
| `src/features/deals/` | `DealsPage`, `DealPage`, `DealForm`, `AddDealDrawer` (opened from the top bar on any page), `StagePill`, `hooks.ts`, `rules.ts`, `stages.ts` (stage order, labels, colours, the `chartColors` map). |
| `src/features/activities/` | `ActivityForm`, `Timeline`, `hooks.ts`. |
| `src/features/pipeline/` | `PipelinePage`, `BoardSummary`, `Column`, `DealCard`, `board.ts` (moves and totals). |
| `src/features/dashboard/` | `DashboardPage`, `SummaryBand`, `StageShareBar`, `RevenueLine`, `IndustryPie`, `WonLostBars`, `Funnel`, `FollowUps`, `RecentActivity`, `hooks.ts`. |
| `src/**/*.test.ts(x)` | Next to the code they test. See Proof. |

### End-to-end (`e2e/`)

| File | Purpose |
|---|---|
| `playwright.config.ts` | Chrome only (`channel: "chrome"`). Two `webServer` entries: backend on 8001 with `ACCOUNTABLE_DB_PATH=e2e/.data/test.db`, and frontend on 5174 proxying to 8001 (concern 15). |
| `global-setup.ts` | Reseeds the test database before the run. |
| `fixtures.ts` | A shared `page` fixture that fails the test on any console error, and on any request that leaves the local machine. |
| `*.spec.ts` | See Proof. |

## Order of Work

Each phase ends with its tests passing, a short check in the browser where there is UI, and a log row in `docs/STATUS.md`. A phase starts only when the one before it is done.

### Phase 0: Doc tidy-up

1. Update the "Look and feel" section of `docs/intent.md` to match the brand skill (concern 1).
2. Add `.gitignore`.

**Done when:** the brand is described the same way in `intent.md`, `spec.md` and the brand skill.

### Phase 1: Scaffold (spec build step 1)

1. Root `package.json` with workspaces and scripts; `pyproject.toml` with `accountable` as an installable package; `.python-version`; `shared/`.
2. Backend core: `settings.py`, `db.py`, `clock.py`, and `main.py` with `create_app()` and one `GET /api/health`. An empty `crm/` area with one router, to prove the "area plugs into `create_app()`" pattern.
3. Frontend skeleton in the `app/`, `components/ui/`, `lib/`, `features/` layout, with one page that calls `/api/health`.
4. `export_openapi.py` and `npm run gen:types`; the health call goes through the generated types.
5. Wire up the commands:
   - `npm run dev`: `predev` runs `uv sync`, then `concurrently` starts both apps (R1.1, R1.2, concern 5).
   - `npm run seed`: a stub for now (R1.5).
   - `npm test`: Vitest, then pytest, then Playwright, stopping at the first failure (R1.6).
6. One placeholder test in each runner, so `npm test` proves all three run.

**Done when:**
- On Windows, `npm install` followed by `npm run dev` serves the page on `127.0.0.1:5173` and on `localhost:5173`, and the page shows "API ok".
- `npm test` passes all three suites.
- pytest and `uv run` import `accountable` with no path settings.

### Phase 2: Backend (spec build step 2)

1. `crm/tables.py` with foreign keys and the check constraint; `crm/rules.py`; `shared/rule-cases.json`.
2. Services and routers, one resource at a time, in this order:
   1. organizations;
   2. contacts;
   3. deals, including the stage rules and `move`;
   4. activities;
   5. timeline.
3. Delete-impact endpoints, and the delete rules in one transaction each (R2.6 to R2.9).
4. `crm/services/dashboard.py`, built against a small hand-made data set in tests before the seed exists.
5. `crm/sample_data.py`, the real `seed.py`, and the startup auto-seed (R1.3, R1.5, R7). `npm run seed` now works.
6. Regenerate `frontend/openapi.json` with `npm run gen:types`.

**Done when:**
- Every backend test under Proof passes.
- `/docs` (FastAPI's built-in Swagger page, like Swashbuckle in ASP.NET) shows every endpoint from the spec's API table returning seeded data.
- Changes survive a restart of the server (R1.4).

### Phase 3: Frontend shell (spec build step 3)

1. Tailwind v4 through the Vite plugin; `app.css` with the `@theme` tokens, including the "ink" shades (concern 2); the `@fontsource` fonts.
2. `app/`: the `Rail` (88px Midnight, active item marked, tooltips), the `TopBar` (breadcrumb, search, "Add deal"), and all eight routes with placeholder pages.
3. `components/ui/`: `Panel`, `Button`, `Pill`, `Money`, `Field`, `Drawer`, `ConfirmDialog`, and the toaster, plus `cn()`.
4. `lib/api.ts` on the generated types; query hooks pattern in one feature as the example.
5. `lib/format.ts`, `features/deals/rules.ts` and `features/deals/stages.ts`, with their Vitest tests (R2.4, R2.5, concerns 3, 4, 10, 11).

**Done when:**
- Every rail item opens its page.
- A test drawer and confirm dialog open and close.
- The fonts load with the network turned off.

### Phase 4: Tables, record pages, activities (spec build step 4)

1. `DataTable`, built on TanStack Table:
   - search as you type (R3.1);
   - three-click sort, with the custom stage and status orders (R3.2);
   - a row click that opens the record page, with Edit and Delete buttons on each row (R3.4);
   - the "no matches" empty state with "Clear search" (R3.8).
2. Organizations feature:
   - the table with its columns (R3.7);
   - the Add drawer (R3.3);
   - the form (R2.10);
   - the record page (R4.1).
3. Contacts feature:
   - the table with the status filter and its counts (R3.5);
   - the form;
   - the record page (R4.2).
4. Deals feature:
   - the table with the late flag (R3.6);
   - the form, with the "touched fields win" rule (R2.1, R2.2, concern 12);
   - the record page (R4.3).
5. Delete confirms that read the real counts from `delete-impact` (R2.9).
6. Activities feature:
   - the `Timeline`, with the overdue and due-soon tags (R4.4);
   - the `ActivityForm`, with "occurred at" defaulting to now and the page's own record already filled in (R4.5);
   - log, edit, delete, follow-up date, and the "Done" checkbox.

**Done when:**
- Each table can add, search, sort, edit and delete, and the change survives a refresh.
- Record pages link to each other.
- The timeline shows activities and stage events, newest first.

### Phase 5: Pipeline board (spec build step 5)

1. Six columns with header panels (count, value, expected, small bar) and cards (R5.1, R5.2).
2. `BoardSummary` with the open totals, open and late counts, the stacked stage bar and the keyboard hint (R5.4).
3. dnd-kit drag between and within columns, with the Sea Green drop slot. Use a pointer sensor with a small activation distance, so a click still opens the card (R5.3).
4. Optimistic update (R5.4):
   - On drop, the local columns and totals change straight away.
   - Then `POST /deals/{id}/move` runs.
   - If it fails, the order rolls back and a toast shows.
5. Keyboard dragging with Space and the arrow keys, and a Cerulean ring on the picked-up card (R5.6).
6. "+ Add deal" in each column with its stage already chosen, plus the `#stage` and `#add` URL hashes (R5.5, R6.10).
7. Move toasts that show the new probability.

**Done when:**
- Moves between and within columns survive a refresh.
- Totals change before the server replies.
- A forced server error rolls the board back.

### Phase 6: Dashboard (spec build step 6)

1. Summary band and the four tiles, with their links (R6.1, R6.10).
2. Pipeline-by-stage bar and stage entries, each linking to `/pipeline#stage` (R6.4).
3. Revenue line chart with a light fade and a tooltip (R6.2), beside the industry donut with centre and legend hover (R6.9).
4. Won and lost bar chart (R6.3), beside the funnel (R6.5).
5. Follow-ups with "Mark done" and Undo (R6.6), beside recent activity (R6.7). Names link to their record pages (R6.10).
6. Every figure comes from `/api/dashboard`, and every save refreshes it (R6.8).
7. Compare the layout side by side with `docs/mockups/d-final/dashboard.png`.

**Done when:**
- Every figure matches the `/api/dashboard` answer.
- The page looks like mockup D at 1536px wide.

### Phase 7: End-to-end tests and hands-on pass (spec build step 7)

1. Write the Playwright specs listed under Proof.
2. Do the hands-on run-through for success criterion 8, using the checklist under Proof.
3. Fix what it finds, proving the root cause of each bug first.
4. Check the end-to-end tests while `npm run dev` is running (concern 15).
5. Write the "how to run" steps in `docs/STATUS.md` and mark the MVP done.

**Done when:**
- `npm test` passes from a clean clone on Windows.
- The hands-on checklist is complete, with no console errors.
- Every row in the Traceability tables has its proof passing.

## Risks

| # | Risk | What could go wrong | How we handle it |
|---|---|---|---|
| 1 | "Today" in tests | Seeded dates move every day. A test run near midnight can flip "late" or "overdue". | All backend date logic goes through `clock.today()`. Pytest fixes "today" with a fixture. E2e tests compare the screen with what the API returns, not with fixed numbers. |
| 2 | Backend and frontend rules drift apart | `crm/rules.py` and `features/deals/rules.ts` both work out "late" and expected revenue. If one changes, the board's optimistic totals stop matching the server. | Both are tested against `shared/rule-cases.json`. |
| 3 | API shape drift | The frontend sends or expects fields the backend no longer has. | Types are generated from OpenAPI and the client is typed (`openapi-fetch`). `test_openapi.py` fails if `frontend/openapi.json` is out of date. |
| 4 | Delete order versus the check constraint | When a contact is deleted, `SET NULL` could leave an activity linked to nothing, and the constraint then fails the whole delete. | The service deletes "only linked here" activities first, then the record, all in one transaction. Pytest covers each mix of links. |
| 5 | Board positions get out of order | Gaps or duplicate positions after many moves, or after a stage change from the edit form. | Every move renumbers both columns from 0 in one transaction. A pytest test checks that positions are always 0..n-1 after random moves. |
| 6 | Drag and drop in Playwright | dnd-kit needs real pointer moves, and scrolling mid-drag picked the wrong card in the mockup tests. | Drag with `page.mouse` in steps to a point near the top of the target column, kept in view. Also cover the keyboard path, which is steadier. |
| 7 | Optimistic update and server answer disagree | The board shows one total, then jumps after the refetch. | The board uses the same `rules.ts` and `board.ts`, both unit-tested, and the refetch after the move replaces the local copy. |
| 8 | Windows-specific problems | uvicorn `--reload`, `concurrently` killing child processes, a SQLite file locked while a test deletes it, and path separators in scripts. | Develop and test on Windows from Phase 1. Use `pathlib` everywhere. Tests use a fresh temporary folder each and dispose of the engine before cleanup. |
| 9 | Port clashes | `npm run dev` and `npm test` running together. | Dev uses 8000 and 5173. E2e uses 8001 and 5174 with its own database (concern 15). `reuseExistingServer` is off for e2e. Checked in Phase 7. |
| 10 | Money rounding | Dollars sent as floats (for example 0.1 + 0.2) end up as the wrong cents. | Store integer cents. Convert at the API edge with `Decimal`, rounding half up. Pytest covers awkward values. |
| 11 | Industry grouping | "Retail" and "retail " become two slices, or the pie total stops matching the line chart. | Group by trimmed lowercase text and display the most common spelling. Pytest checks that the pie total equals the 12-month revenue. |
| 12 | Schema changes during the build | With no migrations tool, a changed table won't update an existing database file. | During the build, `npm run seed` recreates the tables (note this in STATUS.md). Add Alembic before real data moves to Supabase. |
| 13 | SQLite-only code blocks the move to Postgres | Date functions or SQLite behaviour baked into queries. | Queries use only portable SQLAlchemy Core. Month grouping happens in Python. The SQLite PRAGMA runs only for SQLite URLs. The database URL lives only in `settings.py`. |
| 14 | Recharts colours and SVG | Tailwind classes don't reach inside Recharts' SVG, so chart colours drift off-brand. | Pass `var(--color-…)` values from one `chartColors` map in `features/deals/stages.ts`. Compare by eye with mockup D. |
| 15 | Fonts or assets fetched online | The app breaks offline (an intent constraint). | Fonts come only from `@fontsource`. The e2e fixture fails on any request that leaves `127.0.0.1` or `localhost`. |
| 16 | Chrome not installed | `npm test` fails on a machine without Chrome. | Accepted in TECH_STACK.md. The error says so clearly, and STATUS.md lists Chrome as needed for tests. |
| 17 | Scope creep from mockup D, or over-building the structure | Mockup extras (a "Reset data" button, localStorage state) get built, or abstractions get added "for later". | Build only R1 to R7. Reset stays the `npm run seed` command. No repository interfaces, generic base classes, DI containers or API versioning (spec, "Repository layout"). |

## Proof

The MVP is proven by three test suites run by `npm test`, plus one hands-on pass in Chrome.

### Backend unit tests (pytest, `backend/tests/`)

Each test gets a fresh temporary database, an app from `create_app()`, and a fixed "today".

| File | What it checks |
|---|---|
| `test_openapi.py` | The committed `frontend/openapi.json` equals the app's current schema (Risk 3). |
| `test_seed.py` | The seed meets R7: count per record type; at least 6 industries; every stage and status present; about 4 late deals; about 5 overdue and about 6 due-soon follow-ups; stage events present for moved deals (R7.5); all dates relative to the fixed today. Also: `--reset` wipes and reloads; startup seeds only an empty database (R1.3); data survives a new engine on the same file (R1.4). |
| `crm/test_rules.py` | Default probability per stage; `is_late` for open versus Won/Lost, past, today and future close dates, and no close date; expected revenue; cents conversion and rounding; the shared rule cases. |
| `crm/test_organizations.py` | CRUD; name required; list includes contact and open-deal counts and open value (R3.7); GET one includes contacts and deals; delete keeps contacts and deals with no organization (R2.6); delete-impact counts; 404 for a missing id. |
| `crm/test_contacts.py` | CRUD; name and status required; invalid status rejected; `?status=` filter; GET one includes organization, deals and timeline; delete keeps deals with no main contact; only-linked activities deleted and shared ones kept on the deal (R2.7); delete-impact counts. |
| `crm/test_deals.py` | CRUD; name, stage and value required; value 0 or more; probability 0 to 100; a new deal takes its stage's probability unless one is given (R2.1); a stage change resets probability, records a stage event, sets the close date to today for Won/Lost and keeps it for open stages, including Won back to open (R2.2, concern 8); a manual probability is kept until the stage changes (R2.3); a typed probability or date in the same save wins (concern 12); a stage change from the form goes to the top of the column (concern 14); delete removes stage events and only-linked activities and keeps shared ones on the contact (R2.8). |
| `crm/test_move.py` | Move to another column at an index; reorder within a column (no stage event, probability kept); positions stay 0..n-1 in both columns after many random moves; move into an empty column; an index past the end goes to the bottom. |
| `crm/test_activities.py` | Needs a contact or a deal (or both); type, description and date required; PATCH `done`; edit and delete; an activity linked to both shows on both timelines. |
| `crm/test_timeline.py` | Activities and stage events merged, newest first; "Moved from Proposal to Negotiation" wording; stage events can't be edited or deleted through the API (concern 9). |
| `crm/test_dashboard.py` | Uses a small known data set. Checks:<ul><li>tiles: open value, expected revenue, won this month and its change, overdue count;</li><li>12 monthly buckets ending this month, with empty months as 0;</li><li>won and lost per month;</li><li>pipeline-by-stage shares add up to 100%;</li><li>the funnel counts "this stage or further" and leaves out Lost (concern 7);</li><li>the industry pie: top four plus Other, grouping ignores case and spaces, deals with no organization or no industry go to Other, and the total equals the 12-month revenue (concern 16);</li><li>follow-ups: overdue first, then by date, the 7-day "due soon" window, done ones left out (concern 13);</li><li>recent activity: at most 10 items, mixing activities and stage events.</li></ul> |
| `crm/test_validation.py` | Each bad field returns a 422 that names that field (R2.10). |

### Frontend unit tests (Vitest, next to the code)

| File | What it checks |
|---|---|
| `lib/format.test.ts` | Money as `$48,200` and the short form `$48.2k` (concern 4); dates and date-times in local time (concern 10); "Was due {date}" wording. |
| `lib/api.test.ts` | A 422 body becomes per-field errors; a 404 becomes a clear "not found" error. |
| `features/deals/rules.test.ts` | `isLate` and `expectedRevenue` against `shared/rule-cases.json`. |
| `features/deals/stages.test.ts` | Each stage maps to its brand colour and label; Won is Midnight and Lost is Slate (concern 3). |
| `features/deals/DealForm.test.tsx` | The Zod rules match the server's (required fields and ranges); changing the stage refills the probability unless the user typed one (R2.1, concern 12). |
| `features/organizations/OrganizationForm.test.tsx`, `features/contacts/ContactForm.test.tsx`, `features/activities/ActivityForm.test.tsx` | Required fields are shown before sending (R2.10). ActivityForm also checks that it needs a contact or a deal, that "occurred at" defaults to now, and that the page's own record is filled in already (R4.5). |
| `features/pipeline/board.test.ts` | Column and board totals after a simulated move between columns, within a column and into an empty column; the probability reset on a stage change; a rollback restores the exact old state (R5.4). |
| `components/ui/DataTable.test.tsx` | Case-insensitive search across the given columns; the three-click sort cycle; a custom sort order (stage, status); numbers sorted as numbers; empty values sorted last (concern 11); the empty state with "Clear search" (R3.8). |
| `components/ui/ConfirmDialog.test.tsx` | Shows the impact text with real counts, and deletes only on confirm (R2.9). |

### End-to-end tests (Playwright, `e2e/`, Chrome only)

Every spec uses the shared fixture, so any console error or any request that leaves the local machine fails the test.

| File | What it checks | Success criteria |
|---|---|---|
| `start.spec.ts` | Both `127.0.0.1` and `localhost` land on the dashboard with sample data (R1.2); every page shows data. | 1, 7 |
| `navigation.spec.ts` | Each rail item opens its page with the right item marked; "Add deal" in the top bar opens the drawer from every page. | R6.10 |
| `organizations.spec.ts` | Add in the drawer, search, the "no matches" state, sort, edit, and delete (the confirm shows counts); the change survives a reload; the right columns are shown; clicking a row opens the record page, which lists contacts and deals. | 2, 3 |
| `contacts.spec.ts` | As above for contacts, plus the status filter with counts, and the record page links to the organization. | 2, 3 |
| `deals.spec.ts` | As above for deals; the late pill in the table; editing the stage changes the probability shown in the table. | 2, 3, 4 |
| `pipeline.spec.ts` | Dragging to another column changes the stage and probability, and the deals table shows both. Dragging within a column, including to the top and bottom. Positions survive a reload. Board and column totals change at once, along with the summary's stage bar. Adding a deal in a column starts it at that stage. Late cards stand out. Keyboard move with Space and the arrow keys. A forced server failure rolls the board back and shows a toast. | 4 |
| `activities.spec.ts` | Logging a note with a follow-up on a contact (the form is pre-filled, and the follow-up shows overdue and due-soon tags) and a call on a deal. Both appear newest first. A stage move adds a "Moved from" entry to the timeline and to the dashboard's recent activity. The follow-up shows on the dashboard. "Mark done" removes it and Undo brings it back. Editing and deleting an activity. | 5 |
| `dashboard.spec.ts` | Tile figures match `/api/dashboard`. Marking a deal Won updates "won this month" and the line chart. Tiles and stage-bar parts open the board at the right column. Names in follow-ups and recent activity open their records. The funnel shows a bar per stage. Line and bar tooltips show on hover. The pie centre changes on slice hover, and the pie total equals the revenue total. | 6, 7, R6.10 |
| `reset.spec.ts` | After changes, running the seed command and reloading brings back the sample data. | 2 |

### Hands-on pass (success criterion 8)

Passing tests is not enough. Before the MVP is called done, one person runs it in Chrome the way a salesperson would, with DevTools open:

1. Start with `npm run dev` and land on the dashboard.
2. Visit every page from the rail. Check each one by eye against mockup D and the brand rules: no thin edge borders, no gradients except the line-chart fade, readable colour contrast (concern 2), and made-up names in the sample data (R7.6).
3. Do every action in intent.md once:
   - add, search, sort, edit and delete on each table;
   - filter contacts;
   - open linked records;
   - drag cards between and within columns;
   - add a deal in a column;
   - log an activity with a follow-up, then mark it done;
   - mark a deal Won and see the dashboard change.
4. Refresh, then stop and restart the app, and check that every change is still there.
5. Run `npm run seed` and check the sample data is back.
6. Run `npm test` while `npm run dev` is still running (concern 15).
7. Check the console for errors on every page.
8. Record the date and the result in `docs/STATUS.md`.

## Traceability

Every spec ID, the phase that delivers it and the test that proves it. To check coverage again, search this file for each ID in `spec.md`: every one must have a row here.

### Requirements

| Spec ID | Requirement | Phase | Proof |
|---|---|---|---|
| R1.1 | `npm run dev` starts both apps, works offline | 1 | Phase 1 "done when" check; e2e fixture (no outside requests); hands-on 1 |
| R1.2 | Opening the app lands on the dashboard | 1, 3 | `start.spec` |
| R1.3 | First start creates and seeds the database | 2 | `test_seed` |
| R1.4 | Changes saved, survive refresh and restart | 2 | `test_seed` (new engine, same file); reload steps in e2e specs; hands-on 4 |
| R1.5 | `npm run seed` resets to sample data | 1, 2 | `test_seed`; `reset.spec`; hands-on 5 |
| R1.6 | `npm test` runs all suites on their own database | 1, 7 | Phase 1 and 7 checks; `conftest.py`; `playwright.config.ts` |
| R2.1 | Default probability per stage | 2, 4 | `test_rules`; `test_deals`; `DealForm.test` |
| R2.2 | Stage-change rules | 2, 4, 5 | `test_deals`; `test_move`; `DealForm.test`; `deals.spec`; `pipeline.spec`; `activities.spec` |
| R2.3 | Manual probability kept until the stage changes | 2 | `test_deals`; `test_move` |
| R2.4 | Late deal rule | 2, 3 | `test_rules`; `rules.test`; `deals.spec`; `pipeline.spec` |
| R2.5 | Expected revenue rule | 2, 3 | `test_rules`; `rules.test`; `board.test` |
| R2.6 | Delete organization | 2, 4 | `test_organizations`; `organizations.spec` |
| R2.7 | Delete contact | 2, 4 | `test_contacts`; `contacts.spec` |
| R2.8 | Delete deal | 2, 4 | `test_deals`; `deals.spec` |
| R2.9 | Delete confirm with real counts | 2, 4 | delete-impact tests; `ConfirmDialog.test`; table e2e specs |
| R2.10 | Server and form validation | 2, 4 | `test_validation`; the four form tests |
| R3.1 | Search as you type | 4 | `DataTable.test`; table e2e specs |
| R3.2 | Three-click sort, custom orders | 4 | `DataTable.test`; table e2e specs |
| R3.3 | Add opens a drawer | 3, 4 | Table e2e specs |
| R3.4 | Row Edit and Delete, row click opens the page | 4 | Table e2e specs |
| R3.5 | Contacts status filter with counts | 4 | `contacts.spec` |
| R3.6 | Late pill in the deals table | 4 | `deals.spec` |
| R3.7 | Table columns | 2, 4 | `test_organizations`; table e2e specs |
| R3.8 | Empty search state | 4 | `DataTable.test`; `organizations.spec` |
| R4.1 | Organization page | 4 | `organizations.spec` |
| R4.2 | Contact page | 4 | `contacts.spec` |
| R4.3 | Deal page | 4 | `deals.spec` |
| R4.4 | Timeline | 2, 4 | `test_timeline`; `activities.spec` |
| R4.5 | Log activity form | 4 | `ActivityForm.test`; `activities.spec` |
| R5.1 | Six columns in order | 5 | `pipeline.spec` |
| R5.2 | Card contents, late card | 5 | `pipeline.spec` |
| R5.3 | Drag between and within columns, persists | 2, 5 | `test_move`; `pipeline.spec` |
| R5.4 | Board summary, column totals, optimistic update, rollback | 5 | `board.test`; `pipeline.spec` |
| R5.5 | Add deal in a column | 5 | `pipeline.spec` |
| R5.6 | Keyboard dragging | 5 | `pipeline.spec` |
| R6.1 | Headline tiles | 2, 6 | `test_dashboard`; `dashboard.spec` |
| R6.2 | Revenue line chart | 2, 6 | `test_dashboard`; `dashboard.spec` |
| R6.3 | Won and lost bar chart | 2, 6 | `test_dashboard`; `dashboard.spec` |
| R6.4 | Pipeline by stage | 2, 6 | `test_dashboard`; `dashboard.spec` |
| R6.5 | Sales funnel | 2, 6 | `test_dashboard`; `dashboard.spec` |
| R6.6 | Follow-ups, Mark done | 2, 6 | `test_dashboard`; `activities.spec` |
| R6.7 | Recent activity | 2, 6 | `test_dashboard`; `activities.spec` |
| R6.8 | Figures from `/api/dashboard`, refreshed after changes | 2, 3, 6 | `dashboard.spec` |
| R6.9 | Revenue-by-industry donut | 2, 6 | `test_dashboard`; `dashboard.spec` |
| R6.10 | Clickable dashboard and navigation | 3, 5, 6 | `navigation.spec`; `dashboard.spec` |
| R7.1 | Organizations and industries | 2 | `test_seed` |
| R7.2 | Contacts at every status | 2 | `test_seed` |
| R7.3 | Deals at every stage, about 4 late | 2 | `test_seed` |
| R7.4 | Activities and follow-ups | 2 | `test_seed` |
| R7.5 | Stage events in the seed | 2 | `test_seed` |
| R7.6 | Dates relative to today, made-up names | 2 | `test_seed`; hands-on 2 |
| R8 | Out of scope | All | Risk 17; review only, no test |

### Concerns

| Concern | Topic | Phase | Proof |
|---|---|---|---|
| 1 | The brand skill wins; update `intent.md` | 0 | Phase 0 check |
| 2 | Ink shades for contrast | 3 | Hands-on 2 |
| 3 | Stage colours | 3 | `stages.test` |
| 4 | Money format | 3 | `format.test` |
| 5 | Install steps, `predev` runs `uv sync` | 1, 7 | Phase 1 check; STATUS.md "How to run" |
| 6 | Seed dates relative to today | 2 | `test_seed` |
| 7 | Funnel definition | 2, 6 | `test_dashboard` |
| 8 | Won or Lost moved back to open keeps its date | 2 | `test_deals` |
| 9 | Stage events kept apart from activities | 2 | `test_timeline`; `test_deals` |
| 10 | "Today" is the local date | 2, 3 | `clock.py` with `test_rules`; `format.test` |
| 11 | No close date: never late, sorts last | 2, 4 | `test_rules`; `DataTable.test` |
| 12 | Values typed in the same save win | 2, 4 | `test_deals`; `DealForm.test` |
| 13 | Every open follow-up, 7-day "due soon" | 2, 6 | `test_dashboard` |
| 14 | A form stage change puts the deal at the top of its column | 2 | `test_deals` |
| 15 | Separate test ports and database | 1, 7 | `playwright.config.ts`; Phase 7 step 4; hands-on 6 |
| 16 | What the pie shows | 2, 6 | `test_dashboard`; `dashboard.spec` |
