# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design that can be built. It follows `docs/TECH_STACK.md` for the stack and the project's brand skill (`.claude/skills/brand/SKILL.md`) for the look.

## Concerns

Read these first. Each one is a gap, a conflict or a risk. Each one also says what this spec assumes, so the build can go ahead unless you decide otherwise.

**Decided on 2026-12-03:** concerns 1 to 7 are agreed as assumed below. The brand skill is the brand. Won stays Midnight, and swapping colours is not needed for the MVP. There is no `npm start` wrapper. The end-to-end tests run in Chrome only for now. Tooling decisions are also recorded in `docs/TECH_STACK.md`.

**Design chosen on 2026-12-03:** of the three mockups in `docs/mockups/`, the look of mockup C (narrow icon rail, Midnight summary band, stacked "pipeline by stage" bar) was picked. Feedback on it: the screens must work as a connected app (clicking Pipeline in the rail must open the board), and the dashboard needs a pie chart. Mockup D (`docs/mockups/d-final/`) applies that feedback, was approved as the final design, and is the reference for the build. The Layout section below, R5.4, R6.4, R6.9 and R6.10 follow it. Concern 16 covers the pie chart's data.

1. **The two brands disagree (decided: use the brand skill).** `intent.md` describes an indigo and coral brand, with Plus Jakarta Sans and Inter fonts and a `#F8FAFC` background. The brand skill describes Sea Green, Marigold, Coral, Cerulean and Raspberry, with Instrument Sans, Instrument Serif and JetBrains Mono, a `#F0F4F5` background and Midnight ink. `intent.md` says its own brand "takes priority over any general design guidance", but the brand skill is project-specific, and you asked for it here. **This spec uses the brand skill.** If that's the final call, the "Look and feel" section of `intent.md` should be updated to match, so the two documents stop contradicting each other. If indigo and coral should win, only the "Look and feel" section of this spec needs swapping out: the design tokens all live in one place.
2. **Two brand colours fail the contrast check with white text.** Cerulean `#118AB2` scores 3.96:1 and Raspberry `#EF476F` scores 3.62:1. Normal-size text needs 4.5:1 (WCAG AA). Sea Green and Marigold are also too bright for text on light backgrounds, as the skill itself says. The spec adds darker "text" shades, each checked at 4.6:1 or better on both white and the `#F0F4F5` page (see Look and feel), and uses the bright colours only for fills, chart marks, large text and Midnight-on-colour labels.
3. **Six pipeline stages, five brand colours.** The skill orders colours for side-by-side series: Sea Green, Marigold, Coral, Cerulean, then Raspberry. Raspberry also means "alert", and using it for a stage would clash with the late-deal warning. **Assumed:** the four open stages use Sea Green, Marigold, Coral and Cerulean in that order, Won uses Midnight, and Lost uses a neutral grey (Slate). Sea Mist was considered for Lost but is too pale to see as a dot or a tinted pill on white. So Won is not green. If Won should look like "success", swap New to a neutral and give Won Sea Green.
4. **"Money is always shown with its currency."** The only currency is US dollars. **Assumed:** amounts show as `$48,200`, and short forms on charts show as `$48.2k`. If "with its currency" means the code, use `USD 48,200` instead. It's a one-line change in the money formatter.
5. **"One command" really needs Node, uv and an install step.** Someone non-technical still has to install Node.js and uv once, and to run `npm install` before `npm run dev` the first time. **Assumed:** `npm run dev` runs `uv sync` on its own (through a `predev` script), and `docs/STATUS.md` will give the steps as "install Node and uv once, then `npm install` and `npm run dev`". If a true single command matters, a `npm start` that also runs `npm install` can be added. The end-to-end tests also need Google Chrome installed, as `docs/TECH_STACK.md` asks, so `npm test` fails on a machine without it.
6. **Sample data ages.** The dashboard covers the last 12 months, and deals are meant to look late or due soon. **Assumed:** the seed builds all its dates relative to the day it runs, so a fresh seed always looks alive. A database seeded months ago will drift: follow-ups all become overdue and the charts empty out. `npm run seed` fixes that.
7. **The funnel needs a definition.** "How much value reaches each stage" can be read more than one way. **Assumed:** for each stage from New to Won, the funnel bar is the total value of deals now at that stage or further along. Lost deals are left out, because we don't know how far they got before being lost (sample data has no full stage history).
8. **Moving a Won or Lost deal back to an open stage** keeps its close date, as `intent.md` says. That date is usually today or in the past, so the deal can turn "late" straight away. That's correct by the rules, but it may surprise the user. No change is assumed.
9. **Stage-change entries are not activities.** `intent.md` limits activity types to note, call and email, yet stage changes appear in timelines and recent activity. **Assumed:** they are stored as separate "stage events". They can't be edited or deleted, and they go when their deal is deleted.
10. **"Today" is the computer's local date.** Close dates and follow-up dates are calendar dates with no time zone. An activity's "when it happened" is a local date and time. Overdue means a follow-up date before today, and late means a close date before today.
11. **Deals without a close date.** The close date isn't required. **Assumed:** a deal with no close date is never late, and in the deals table it sorts after deals that have one.
12. **Changing the stage and the probability (or close date) in the same edit.** `intent.md` says a deal takes its new stage's probability when it moves, and a moved-to-Won/Lost deal gets today as its close date. It doesn't say what happens when the user changes the stage and also types a probability or close date in the same save. **Assumed:** a value the user changed in that same form wins over the automatic one. The automatic value only fills in fields the user didn't touch. On the board there is no form, so the automatic values always apply.
13. **Follow-ups far in the future.** Success criterion 5 says follow-ups show on the dashboard "until they're marked done". A short "next 14 days" window would hide a follow-up set for next quarter. **Assumed:** the dashboard lists every open follow-up, overdue first, then the rest by date, with a "due soon" tag for the next 7 days. The panel scrolls if the list is long.
14. **Where a deal lands when its stage changes in the edit form.** On the board the user chooses the spot. From the edit form or the deals table there's no spot to choose. **Assumed:** it goes to the top of its new column, the same as a deal added from a column.
15. **Tests and a running app share ports.** If `npm run dev` is running while `npm test` starts its own app, the two would fight over ports 8000 and 5173. **Assumed:** the end-to-end tests start their own backend on port 8001 and frontend on port 5174, with their own database, so both can run at once.
16. **What the pie chart shows.** The feedback asked for a pie chart but not what it shows. "Pipeline by stage" already shows how open value splits by stage, so a stage pie would repeat it. **Assumed:** the pie shows **revenue won in the last 12 months by the organization's industry**, which nothing else on the dashboard shows. It uses the same Won deals and 12 months as the revenue line chart (R6.2), so the pie's total always equals that chart's total. The four biggest industries get their own slice. Everything else, including deals with no organization or an organization with no industry, goes into "Other". Industry is free text, so values are grouped after trimming spaces and ignoring case ("retail" and "Retail " count as one). If another split is wanted (for example open pipeline by industry, or deals by stage), only the dashboard query and the chart title change.

## Requirements

Numbered so tests and status notes can point at them. "Must" items come straight from `intent.md`, and the rest are design choices made in this spec.

### R1. Running the app

- R1.1 `npm run dev` starts the backend (FastAPI on `127.0.0.1:8000`) and the frontend (Vite on port 5173, set to listen on `127.0.0.1` and `localhost`, local machine only) together. It works on Mac, Linux and Windows and needs no internet connection.
- R1.2 Opening `http://127.0.0.1:5173` (or `http://localhost:5173`) lands on the dashboard. Vite listens on both, so either address works.
- R1.3 On first start, with no database file, the backend creates the database and fills it with sample data.
- R1.4 Every change is saved at once in a local SQLite file (`backend/data/accountable.db`), so it's still there after a browser refresh and after a restart.
- R1.5 `npm run seed` deletes all data and reloads the sample data.
- R1.6 `npm test` runs the frontend unit tests, the backend unit tests and the end-to-end tests, and fails if any of them fails. Tests use their own database file and never touch the real one.

### R2. Records and rules

Fields marked * are required.

| Record | Fields |
|---|---|
| Organization | name*, website, industry, notes |
| Contact | name*, email, phone, job title, organization (optional), status* (`lead`, `qualified`, `customer`) |
| Deal | name*, organization (optional), main contact (optional), stage* (`new`, `qualified`, `proposal`, `negotiation`, `won`, `lost`), value* (USD, 0 or more, whole cents), probability (0 to 100, whole number), close date, position (order within its column) |
| Activity | type* (`note`, `call`, `email`), contact and/or deal (at least one*), description*, occurred at* (date and time), follow-up date, done (yes/no) |
| Stage event | deal, from stage, to stage, occurred at (made by the system only) |

- R2.1 **Default probability per stage:** New 20, Qualified 40, Proposal 60, Negotiation 80, Won 100, Lost 0. A new deal starts with its stage's probability unless one is typed in.
- R2.2 **When a deal's stage changes**, whether by the board, the edit form or the API:
  - its probability is reset to the new stage's default, even if it was set by hand before;
  - a stage event "Moved from {old} to {new}" is recorded;
  - if the new stage is Won or Lost, the close date becomes today (it can be edited afterwards);
  - if the new stage is open, the close date is left as it is;
  - in the edit form, a probability or close date the user changed in the same save wins over these automatic values (concern 12);
  - a deal whose stage changed outside the board goes to the top of its new column (concern 14).
- R2.3 A probability set by hand is kept until the stage changes. Reordering a deal within its own column doesn't count as a stage change.
- R2.4 **Late deal:** the stage is open (New to Negotiation) and the close date is before today.
- R2.5 **Expected revenue** of a deal = value × probability ÷ 100.
- R2.6 **Deleting an organization** keeps its contacts and deals, which are left with no organization.
- R2.7 **Deleting a contact** keeps its deals, which are left with no main contact. Activities linked only to that contact are deleted. Activities linked to that contact and a deal stay, linked to the deal only.
- R2.8 **Deleting a deal** deletes its stage events and the activities linked only to it. Activities linked to the deal and a contact stay, linked to the contact only.
- R2.9 Every delete asks first, and the confirm box says what will happen to linked records, with real counts. For example: "Delete Acme Corp? Its 4 contacts and 3 deals will stay, with no organization."
- R2.10 The server checks the required fields and value ranges and answers with a clear error for each field. The forms show the same rules before sending.

### R3. Tables (Organizations, Contacts, Deals)

- R3.1 Each table has a search box that matches as you type, ignoring case, against the main text columns. Organizations match on name, industry and website. Contacts match on name, email, phone, job title and organization name. Deals match on name, organization and contact.
- R3.2 Clicking a column heading sorts by that column. Click again to reverse, and a third click clears the sort. Stage sorts in pipeline order (New to Lost) and contact status in the order lead, qualified, customer, not alphabetically. Money and numbers sort as numbers.
- R3.3 An "Add" button opens a form in a side panel (a drawer).
- R3.4 Each row has Edit (opens the same drawer, filled in) and Delete (opens the confirm box). Clicking anywhere else on a row opens the record's page.
- R3.5 The Contacts table has a status filter: All, Leads, Qualified, Customers. Each option shows its count.
- R3.6 In the Deals table, late deals stand out: a Raspberry "Late" pill next to the close date, and the close date in Raspberry text.
- R3.7 Columns:
  - Organizations: Name, Industry, Website, Contacts (count), Open deals (count), Open value.
  - Contacts: Name, Status, Organization, Job title, Email, Phone.
  - Deals: Name, Stage, Value, Probability, Expected, Organization, Main contact, Close date.
- R3.8 Empty states: if a search matches nothing, say so in plain words and offer to clear the search.

### R4. Record pages

- R4.1 **Organization page:** its details, a list of its contacts and a list of its deals (each one opens its page), with Edit and Delete.
- R4.2 **Contact page:** details, status, a link to the organization, the contact's deals, and the timeline. Edit, Delete and "Log activity" buttons.
- R4.3 **Deal page:** stage, value, probability, expected revenue, close date (late flag if late), organization and main contact as links, and the timeline. Edit, Delete and "Log activity" buttons.
- R4.4 **Timeline:** activities and stage events, newest first. Each item shows its type icon, its description, the related record (for example "with Dana Lee" on a deal page) and when it happened. An activity with a follow-up shows the date, plus a "Done" checkbox and an overdue or due-soon tag. Activities have Edit and Delete.
- R4.5 **Log activity** form: type, description, occurred at (defaults to now), an optional follow-up date, and the related contact and deal. The page's own record is filled in already, and the other one can be added.

### R5. Pipeline board

- R5.1 There is one column per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost.
- R5.2 A card shows the deal name, the organization, the value, the probability and the close date. A late card gets a Raspberry "Late" pill and a Raspberry date.
- R5.3 Dragging a card to another column changes its stage and applies R2.2. Dragging within a column changes its place. A card can be dropped at any position, and it stays there after a refresh.
- R5.4 The board header shows the **total value and expected revenue of open deals** (New to Negotiation), the open deal count and the late count, with the same stacked "pipeline by stage" bar as the dashboard (R6.4) and a short keyboard hint for R5.6. Each column header shows its count, total value, expected revenue and a small bar of expected revenue as a share of the column's value. All of them update the moment a card is dropped, before the server replies (an optimistic update), and roll back with an error message if the save fails.
- R5.5 Each column has a "+ Add deal" button that opens the deal form with that stage already chosen. The new deal goes to the top of the column.
- R5.6 Dragging also works with the keyboard (focus a card, press Space, use the arrow keys, press Space to drop).

### R6. Dashboard

- R6.1 **Headline tiles:** open pipeline value, expected revenue (open deals), won this month (with the change against last month), and follow-ups overdue.
- R6.2 **Revenue won, last 12 months** (line chart): revenue from Won deals by the month of their close date. It covers 12 months, up to and including the current month, and months with nothing won show as 0.
- R6.3 **Deals won and lost per month** (bar chart): the same 12 months, a Won series next to a Lost series.
- R6.4 **Pipeline by stage** (the pipeline visual): one stacked horizontal bar across the panel, split into the four open stages in stage colours, each part as wide as its share of open value. Under it, one entry per stage: name, deal count, share in %, total value and expected revenue.
- R6.5 **Sales funnel:** for each stage from New to Won, the value that reached that stage or went further (see concern 7). Drawn as tapering bars, with the drop-off between stages shown as a percentage.
- R6.6 **Follow-ups:** every open follow-up (not done), overdue ones first (Raspberry "Overdue" tag), then the rest by date, with a Marigold "Due soon" tag on those due within 7 days (concern 13). Each one has a "Done" checkbox and a link to its contact or deal. The panel scrolls when the list is long.
- R6.7 **Recent activity:** the 10 most recent activities and stage events across all records, each linked to its record.
- R6.8 All figures come from the server's `/api/dashboard` answer, so they match the data, and they refresh after any change. A deal marked Won or a new follow-up shows up as soon as you go back to the dashboard.
- R6.9 **Revenue won by industry** (a donut-style pie chart, concern 16): revenue from Won deals with a close date in the same 12 months as R6.2, grouped by the organization's industry. Up to four industry slices plus "Other", in the chart series colours (Sea Green, Marigold, Coral, Cerulean) with Slate for Other. The centre shows the total. A legend beside it lists each slice with its value and share in %. Hovering a slice or a legend row highlights the slice and shows its name, value and share in the centre.
- R6.10 **The dashboard works as a way into the app, not only as a report:**
  - The left rail goes to every page (Dashboard, Pipeline, Deals, Contacts, Organizations) on one click, with the current page marked.
  - The open pipeline and expected revenue tiles open the pipeline board, and "won this month" opens it at the Won column. The overdue tile scrolls to the follow-ups panel.
  - Each part of the "pipeline by stage" bar, and each stage entry under it, opens the board at that stage's column (`/pipeline#proposal`).
  - Deal and contact names in follow-ups and recent activity link to their record pages.
  - The line and bar charts show a tooltip on hover with the month and its figures.
  - "Add deal" in the top bar opens the deal form from any page.

### R7. Sample data

- R7.1 12 organizations across at least 6 industries (for example Software, Manufacturing, Healthcare, Retail, Logistics, Education, Finance).
- R7.2 About 40 contacts, with leads, qualified contacts and customers all present. Most belong to an organization, and a few don't.
- R7.3 About 45 deals in every stage. Won and Lost deals are spread over the past 12 months, with more won in recent months so the line chart has a shape. Open deals close over the next 3 months. Around 4 open deals are late.
- R7.4 About 80 activities, mixing notes, calls and emails, some linked to both a contact and a deal. There are around 5 overdue follow-ups, around 6 due within a week, and some marked done.
- R7.5 Stage events for deals that have moved, so timelines and recent activity have entries.
- R7.6 All dates are worked out relative to the day the seed runs (concern 6). Names and companies are made up and don't name real businesses.

### R8. Out of scope

As in `intent.md`: sign-in, accounts, several users, dark mode, phone layouts, AI, email/calendar/phone integrations, other currencies, extra reports, tags or custom fields, editable stages, import and export.

## Look and feel

Taken from the brand skill. The MVP is light mode only, for screens 1280px wide and up.

### Colour tokens

The tokens are Tailwind theme variables, declared once in the `@theme` block of `frontend/src/styles/app.css`. Tailwind turns each `--color-*` variable into utility classes, so `--color-sea-green` gives `bg-sea-green`, `text-sea-green`, `fill-sea-green` and so on. The same value is also a plain CSS variable at runtime, so charts can use `var(--color-sea-green)`.

| Token | Value | Use |
|---|---|---|
| `--color-sea-green` | `#06D6A0` | Primary buttons (Midnight text), active nav marker, main chart series, stage New |
| `--color-sea-green-ink` | `#047A5C` | Links and Sea Green text on light backgrounds (5.3:1 on white) |
| `--color-marigold` | `#FFC145` | Second chart series, stage Qualified, "due soon" tag (Midnight text) |
| `--color-marigold-ink` | `#8A5A00` | Marigold text on light backgrounds (5.9:1) |
| `--color-coral` | `#F78C6B` | Third series, stage Proposal, secondary call to action (Midnight text) |
| `--color-cerulean` | `#118AB2` | Information, stage Negotiation, fills and large text only |
| `--color-cerulean-ink` | `#0E7699` | Cerulean small text, or white text on Cerulean (5.2:1) |
| `--color-raspberry` | `#EF476F` | Late and overdue markers, danger fills, chart marks |
| `--color-raspberry-ink` | `#C2264B` | Late or overdue text, Delete button with white text (5.7:1) |
| `--color-midnight` | `#073B4C` | Body text, headings, rail and summary band background, stage Won |
| `--color-sea-mist` | `#CDD8DB` | Text on the dark rail and band (8.3:1 on Midnight), dividers |
| `--color-slate` | `#4A6670` | Secondary text (6.1:1 on white), stage Lost |
| `--color-page` | `#F0F4F5` | Page background |
| `--color-panel` | `#FFFFFF` | Cards, panels, tables, drawers |

Note: Tailwind's built-in `slate` colour scale is replaced by the brand `slate` above. Use the brand colours, not Tailwind's default palette, everywhere in the app.

- Chart series order: Sea Green, Marigold, Coral, Cerulean, Raspberry.
- Panels are white, rounded (14px radius) and soft-shadowed (`0 1px 2px rgb(7 59 76 / 6%), 0 8px 24px rgb(7 59 76 / 6%)`), with no outline. These are theme variables too: `--radius-panel` and `--shadow-panel`, used as `rounded-panel shadow-panel`. Panels are separated by shadow and space, never by thin borders or a border on one edge.
- No gradient fills, except a very light fade under the revenue line chart.

### Type

- **Instrument Sans** for headings and body text. **JetBrains Mono** for numbers, money and dates in tables, cards and tiles, with tabular figures so columns line up. **Instrument Serif** is used once, for the short tagline under the dashboard greeting.
- The fonts are bundled through `@fontsource` npm packages, so they work offline with no Google Fonts call. They are set as the theme's `--font-sans`, `--font-serif` and `--font-mono`, so `font-sans`, `font-serif` and `font-mono` pick them. Numbers use `font-mono tabular-nums`.
- Scale: page title 28/36 semibold, section title 18/26 semibold, body 14/22, small 12/16. Tile figures are 32px JetBrains Mono.

### Layout

The reference is mockup D in `docs/mockups/d-final/` (open `dashboard.html` in a browser; it is clickable).

- **Left rail:** a fixed icon rail, 88px wide, in Midnight. A Sea Green "A" mark on top, then one item per page (icon over a short label in Sea Mist): Dashboard, Pipeline, Deals, Contacts, Orgs. The active item is white on a lighter Midnight tint, with its icon in Sea Green. Each item has its full name as a tooltip.
- **Top bar** on every page: where you are ("Accountable / Pipeline"), a search box and the primary "Add deal" button. The main area has 28px to 32px padding, with panels below on the page background.
- **Dashboard, top to bottom:**
  1. A Midnight summary band (22px radius): the date, "Good morning" greeting, the Instrument Serif tagline, which says how many deals are late, and the four headline tiles (R6.1) as lighter Midnight tiles with Sea Mist labels, white figures and a coloured dot per tile.
  2. Pipeline by stage (R6.4), full width.
  3. Revenue won line chart (3/5) beside revenue won by industry (2/5, R6.9).
  4. Deals won and lost beside the sales funnel (half and half).
  5. Follow-ups beside recent activity (half and half).
- **Pipeline:** a summary panel with the open totals and the stacked stage bar (R5.4), then six columns that scroll sideways if the window is narrow. Each column has a white header panel (stage-colour square, name, count pill, value, expected, small bar), an "Add deal" button, then white cards on the page background. A card shows name, organization, value, probability and close date as small mono chips. A late card swaps the date chip for a Raspberry "Late" pill and adds "Was due {date}" in Raspberry. While dragging, a Sea Green slot shows where the card will land. A card picked up with the keyboard gets a Cerulean ring.
- **Feedback:** short toasts (bottom right, Midnight) confirm moves ("Dock scheduling moved to Negotiation. Probability is now 80%."), adds and "Mark done", with Undo on "Mark done".
- Forms open in a right-hand drawer, 480px wide. Delete confirms are a centred dialog.
- Stage and status pills: rounded, with a tinted background in the stage colour at 18% (for example `bg-sea-green/18`) and Midnight text, plus a solid dot in the full stage colour. This keeps the text readable for every colour.

### Words

Plain business English, short labels, no exclamation marks. Examples: "Add deal", "Log activity", "Mark done", "Delete contact?", "No deals match "acme"." Money is always shown with `$`.

## Design

### Overview

```
browser (React SPA, Vite dev server :5173)
   |  fetch /api/...   (Vite proxies /api to :8000)
   v
FastAPI (:8000)  ->  service functions  ->  SQLAlchemy Core  ->  SQLite file
```

For a .NET reader: FastAPI is like ASP.NET Core minimal APIs, and Pydantic models are like request/response DTOs with DataAnnotations validation. SQLAlchemy Core is a typed SQL query builder, closer to Dapper plus a LINQ-style builder than to Entity Framework (no change tracking). TanStack Query on the frontend is a cache-and-fetch layer for server data, a bit like a typed `HttpClient` wrapper with built-in caching.

### Repository layout

```
package.json            npm scripts, workspaces: ["frontend"]
pyproject.toml, uv.lock backend Python project (uv); `accountable` is an installable package
shared/
  rule-cases.json       late / expected-revenue cases read by both pytest and Vitest
backend/
  accountable/
    main.py             create_app(): builds the FastAPI app and includes each area's routers; `app = create_app()`
    settings.py         reads environment variables once (database path, later the Supabase URL)
    db.py               engine from settings, shared metadata, get_connection(); SQLite PRAGMA only when SQLite
    clock.py            today() and now(), the one source of "today"
    seed.py             `python -m accountable.seed`: recreates the tables and loads each area's sample data
    export_openapi.py   writes the OpenAPI schema to a file, for the frontend's generated types
    crm/                the CRM business area (future areas, such as invoicing, sit beside it)
      tables.py         organizations, contacts, deals, activities, stage_events
      rules.py          stage probabilities, late check, expected revenue
      schemas.py        Pydantic request/response models
      services/         organizations.py, contacts.py, deals.py, activities.py, timeline.py, dashboard.py
      routers/          one per resource
      sample_data.py    sample data generator, dates relative to today
  tests/                pytest, mirroring the package (tests/crm/...)
  data/                 accountable.db (git-ignored)
frontend/
  openapi.json          exported backend schema (committed)
  src/
    app/                App.tsx, routes, layout (Rail, TopBar), query client
    components/ui/      generic brand-styled parts: Button, Panel, Pill, Drawer, ConfirmDialog, DataTable, Field, Money
    lib/                cn(), money/date formatting, api.ts (typed client), api-types.ts (generated)
    features/
      organizations/    pages, form, query hooks
      contacts/         pages, form, query hooks
      deals/            pages, form, query hooks, rules.ts, stages.ts
      activities/       ActivityForm, Timeline, query hooks
      pipeline/         Board, Column, DealCard, board.ts
      dashboard/        page and its panels
    styles/             app.css (Tailwind import, @theme brand tokens, base styles)
e2e/                    Playwright tests + playwright.config.ts
```

- **Grouped by business area, layers inside.** Accountable will grow from a CRM into a Business OS with ERP, so code is grouped by area first (`crm/` in the backend, `features/` in the frontend), with tables, rules, schemas, services and routers inside each area. For a .NET reader: each area is like its own namespace in a modular monolith (`Accountable.Crm`), instead of one project with shared `Controllers/`, `Services/` and `Models/` folders. A new area is a new folder plus one line in `create_app()`.
- **Dependency direction.** Areas use the shared core (`settings`, `db`, `clock`); the core never imports an area. In the frontend, `components/ui/` and `lib/` never import from `features/`.
- **No extra layers.** No repository interfaces, generic base services, dependency-injection containers or API versioning for now. Services are plain functions that take a connection.

### Backend

- **Database:** SQLite through SQLAlchemy Core (`Table` objects, `select()`/`insert()`/`update()`/`delete()`, with no raw SQL). Foreign keys are switched on with `PRAGMA foreign_keys=ON` in a SQLAlchemy `connect` event. This connection setting is the one SQL string allowed, because SQLite has no other way to turn foreign keys on. All data reads and writes use Core. The path comes from `ACCOUNTABLE_DB_PATH`, defaulting to `backend/data/accountable.db`, and is read only in `settings.py`, which turns it into a database URL. Moving to Supabase (Postgres) later is then a settings change, so queries must stay portable: no SQLite-only SQL functions (for example, the dashboard groups by month in Python, not with SQLite's `strftime`).
- **Tables:**
  - `organizations(id, name, website, industry, notes, created_at, updated_at)`
  - `contacts(id, name, email, phone, job_title, organization_id → organizations ON DELETE SET NULL, status, created_at, updated_at)`
  - `deals(id, name, organization_id → SET NULL, contact_id → contacts SET NULL, stage, value_cents INTEGER, probability INTEGER, close_date DATE NULL, position INTEGER, created_at, updated_at)`
  - `activities(id, type, contact_id → contacts SET NULL, deal_id → deals SET NULL, description, occurred_at, follow_up_date NULL, done BOOLEAN, created_at, updated_at)` with a check that at least one of `contact_id` and `deal_id` is set
  - `stage_events(id, deal_id → deals ON DELETE CASCADE, from_stage, to_stage, occurred_at)`
- **Delete rules (R2.6 to R2.8)** are done in one transaction in the service layer. First, delete the activities whose only link is the record being deleted. Then delete the record and let `SET NULL` clear the other links. The check constraint makes sure no activity is ever left linked to nothing.
- **Money** is stored as integer cents, so totals never pick up floating-point errors. The API sends `value` as a number of dollars with up to 2 decimals.
- **Position** is a whole number per stage column, where 0 is the top. A move renumbers the source and target columns in one transaction.
- **Schema setup:** `metadata.create_all()` on startup, then seed if the tables are empty. No migrations tool is needed for the MVP.

### API

All JSON, under `/api`. Errors use FastAPI's standard 422 body for validation and 404 for missing records.

| Method and path | Purpose |
|---|---|
| `GET/POST /organizations`, `GET/PUT/DELETE /organizations/{id}` | CRUD. GET one includes `contacts` and `deals`. |
| `GET /organizations/{id}/delete-impact` | Counts for the confirm box. |
| `GET/POST /contacts`, `GET/PUT/DELETE /contacts/{id}` | CRUD. List takes `?status=`. GET one includes `organization`, `deals` and `timeline`. |
| `GET /contacts/{id}/delete-impact` | Counts of deals kept, activities deleted and activities kept on a deal. |
| `GET/POST /deals`, `GET/PUT/DELETE /deals/{id}` | CRUD. PUT with a new stage applies R2.2. GET one includes `timeline`. |
| `POST /deals/{id}/move` | Body `{stage, index}`. Moves the deal on the board, applies R2.2 if the stage changed, and returns the updated deal. |
| `GET /deals/{id}/delete-impact` | Counts for the confirm box. |
| `POST /activities`, `PUT/DELETE /activities/{id}` | CRUD. `PATCH /activities/{id}` with `{done}` for the checkbox. |
| `GET /dashboard` | Tiles, 12-month series, pipeline by stage, funnel, revenue won by industry (top four plus Other), follow-ups, recent activity. |

- Lists are small (tens to hundreds of rows), so list endpoints return every row. Search and sort happen in the browser table.
- Every deal in a response carries the computed `expected_revenue` and `is_late`, so the frontend never works these out on its own for display. The board's optimistic totals use the same rules in `frontend/src/features/deals/rules.ts`, which is tested against the same cases as the backend (`shared/rule-cases.json`).
- **Frontend types come from the backend.** `npm run gen:types` exports FastAPI's OpenAPI schema to `frontend/openapi.json` and turns it into TypeScript types with `openapi-typescript`. The frontend calls the API through `openapi-fetch`, so a request or response that doesn't match the backend fails the type check. For a .NET reader: like generating a typed C# client from Swagger with NSwag. A pytest test fails if `frontend/openapi.json` is out of date.
- **Migrations later.** `metadata.create_all()` is enough while the only data is local and reseedable. Alembic is added before real data moves to Supabase.

### Frontend

| Need | Library |
|---|---|
| Routing | React Router |
| Server data, cache, optimistic updates | TanStack Query |
| Tables (search, sort) | TanStack Table |
| Charts | Recharts (`LineChart`, `BarChart`, `PieChart` with an inner radius for the donut, `Tooltip`) |
| Drag and drop board | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Forms and validation | React Hook Form + Zod |
| Dialogs, drawers, selects, checkboxes | Radix UI primitives |
| Toasts | Sonner |
| Icons | Lucide |
| Dates | date-fns |
| Styling | Tailwind CSS v4 (`tailwindcss`, `@tailwindcss/vite`) |
| API types and typed fetch | `openapi-typescript` (generates types), `openapi-fetch` (typed client) |
| Joining conditional classes | `clsx` + `tailwind-merge` (one `cn()` helper in `lib/`) |
| Fonts | `@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono` |

- **Styling uses Tailwind CSS v4.** It is added through the `@tailwindcss/vite` plugin in `vite.config.ts`, so there is no `tailwind.config.js` and no PostCSS setup. `styles/app.css` holds `@import "tailwindcss";`, the `@theme` block with every brand token (colours, fonts, panel radius and shadow), and a few base styles (page background, body text colour). That keeps the brand in one file (see concern 1).
- Components style themselves with utility classes in their JSX, for example `<div className="rounded-panel bg-panel p-6 shadow-panel">`. For a .NET reader: think of it as a ready-made set of small CSS classes, like Bootstrap's `p-3` or `text-muted`, but generated from our own theme and with only the classes actually used ending up in the build.
- Repeated looks (buttons, pills, panels, inputs) live in small React components such as `Button`, `Pill` and `Panel`, not in copied class lists. Use `cn()` to merge a component's classes with extra ones passed in.
- Use only theme colours (`bg-sea-green`, `text-raspberry-ink`, and so on), never raw hex values or Tailwind's default palette in components. Thin borders and gradient utilities are not used, matching the panel rule above.
- Radix UI parts have no styles of their own, so they are styled with Tailwind classes too, using `data-[state=open]:` variants for open and closed states.
- Recharts draws SVG, so chart colours are passed as `var(--color-sea-green)` and so on, read from the same theme.
- Routes: `/` (dashboard), `/pipeline`, `/deals`, `/deals/:id`, `/contacts`, `/contacts/:id`, `/organizations`, `/organizations/:id`.
- After any save, the related queries are refreshed (invalidated), so tables, record pages and the dashboard stay in step.
- The pipeline keeps a local copy of the columns while dragging. On drop it updates the columns and totals at once, calls `POST /deals/{id}/move`, and on failure restores the old order and shows a toast.

### Commands

| Command | What it runs |
|---|---|
| `npm run dev` | `predev`: `uv sync`. Then `concurrently` runs `uv run uvicorn accountable.main:app --port 8000 --reload` and `npm run dev -w frontend`. |
| `npm run seed` | `uv run python -m accountable.seed --reset` |
| `npm run gen:types` | `uv run python -m accountable.export_openapi frontend/openapi.json`, then `openapi-typescript` writes `frontend/src/lib/api-types.ts`. Run after any API change. |
| `npm test` | `vitest run` (frontend), then `uv run pytest`, then `playwright test` |

### Tests

- **Backend (pytest):** stage rules (probability reset, manual probability kept, close date on Won/Lost, stage events), the delete rules with shared activities, move and reorder, dashboard figures against a small known data set (12-month buckets, funnel, overdue, industry grouping with top four plus Other and its total equal to the 12-month revenue), validation errors, and the committed `frontend/openapi.json` matching the app. Each test gets a fresh temporary database and an app from `create_app()`.
- **Frontend (Vitest):** money and date formatting, late and expected-revenue rules, column totals after a simulated move, table search and sort helpers.
- **End to end (Playwright Test, installed Chrome via `channel: "chrome"`):** `webServer` starts the backend on port 8001 with `ACCOUNTABLE_DB_PATH` pointing at a test file that is reseeded before the run, plus the frontend on port 5174 proxying to it (concern 15). Covers the success criteria in `intent.md`: dashboard loads with data; add, search, sort, edit and delete on each table, surviving a reload; contact status filter; record pages show linked records; drag between and within columns, surviving a reload, with totals changing; add a deal in a column; log an activity and follow-up and see it on the timeline and dashboard; mark it done; every rail item opens its page; dashboard tiles and stage-bar parts open the board at the right column; the industry pie shows and its centre changes on hover; no console errors on any page.
- Passing tests isn't the finish line. Criterion 8 in `intent.md` also needs a hands-on run-through in a real browser, checking each screen by eye.

## Build order

1. Scaffold: root `package.json`, workspaces, `pyproject.toml`, the three commands working on an empty app.
2. Backend: tables, rules, services, API and seed, with pytest.
3. Frontend shell: Tailwind setup and the `@theme` brand tokens, fonts, icon rail and top bar, routing, shared components (toast, drawer, tooltip).
4. Organizations, Contacts and Deals tables and record pages, plus activities and timelines.
5. Pipeline board.
6. Dashboard.
7. End-to-end tests, a hands-on browser pass, and updating `docs/STATUS.md`.
