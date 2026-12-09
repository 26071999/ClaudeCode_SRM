# Spec: Accountable

This spec describes Accountable as it stands today: what it does, the rules it follows, how it looks and how it is built. It is the source of truth for the product. When a change is made, its intent and plan live in `docs/changes/<branch name>/`, and the change updates this spec so it keeps describing the whole product.

The stack is in `docs/TECH_STACK.md`. The look follows the project's brand skill (`.claude/skills/brand/SKILL.md`), which takes priority over any general design guidance.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## What Accountable is

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

- **Users:** one salesperson, using Accountable on their own computer every day. The rest of the sales team joins later.
- **Other systems:** none yet.
- **Five sections:** Dashboard (the landing page), Organizations, Contacts, Deals and Pipeline.
- **Four kinds of record:** organization, contact, deal and activity, plus stage events that the system records when a deal changes stage.

### Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch.

### Not in the product yet

Sign-in, user accounts or several users sharing data; a record of who did what; following the device's own dark mode setting; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data; making Accountable available beyond the computer it runs on.

## Concerns

Decisions on points that could be read more than one way. They are settled, and the rules below follow them. They keep their numbers because code, tests and the requirements refer to them as "concern N".

1. **The brand.** The brand skill is the brand: Sea Green, Marigold, Coral, Cerulean and Raspberry, with Instrument Sans, Instrument Serif and JetBrains Mono. Light mode has a `#F0F4F5` background, white panels and Midnight ink; dark mode has a `#04232E` background, black panels and Sea Mist ink. All design tokens, for both modes, live in one place ("Look and feel" below, and `frontend/src/styles/app.css`).
2. **Two brand colours fail the contrast check with white text.** Cerulean `#118AB2` scores 3.96:1 and Raspberry `#EF476F` scores 3.62:1, below the 4.5:1 that normal-size text needs (WCAG AA). Sea Green and Marigold are too bright for text on light backgrounds. So there are darker "ink" shades, each 4.6:1 or better on both white and the `#F0F4F5` page (see Look and feel), and the bright colours are used only for fills, chart marks, large text and Midnight-on-colour labels. In dark mode the same rule holds the other way round: the `-ink` tokens switch to lighter shades, each 7:1 or better on both black panels and the `#04232E` page, and all text meets at least 4.5:1 (3:1 for large text) against what it sits on.
3. **Six pipeline stages, five brand colours.** Raspberry means "alert", so it isn't used for a stage. The four open stages use Sea Green, Marigold, Coral and Cerulean in that order, Won uses Midnight, and Lost uses Slate. Midnight and Slate nearly vanish on black, so in dark mode Won uses Sea Mist and Lost a lighter slate (`--color-stage-won`, `--color-stage-lost`).
4. **Money format.** The only currency is US dollars. Amounts show as `$48,200`, and short forms on charts as `$48.2k`.
5. **"One command".** Someone still has to install Node.js and uv once, and run `npm install` before the first `npm run dev`. `npm run dev` runs `uv sync` on its own (through `predev`). There is no `npm start` wrapper. The end-to-end tests need Google Chrome, so `npm test` fails on a machine without it.
6. **Sample data ages.** The seed builds all its dates relative to the day it runs, so a fresh seed always looks alive. A database seeded months ago drifts (follow-ups all become overdue, charts empty out); `npm run seed` fixes that.
7. **The funnel.** For each stage from New to Won, the funnel bar is the total value of deals now at that stage or further along. Lost deals are left out, because we don't know how far they got before being lost.
8. **Moving a Won or Lost deal back to an open stage** keeps its close date. That date is usually today or in the past, so the deal can turn "late" straight away. That's correct by the rules.
9. **Stage-change entries are not activities.** Activity types are note, call and email. Stage changes are stored as separate "stage events". They can't be edited or deleted, and they go when their deal is deleted.
10. **"Today" is the computer's local date.** Close dates and follow-up dates are calendar dates with no time zone. An activity's "when it happened" is a local date and time. Overdue means a follow-up date before today, and late means a close date before today.
11. **Deals without a close date** are never late, and in the deals table they sort after deals that have one. Empty values sort last in every table.
12. **Changing the stage and the probability (or close date) in the same edit.** A value the user changed in that same form wins over the automatic one. The automatic value only fills in fields the user didn't touch. On the board there is no form, so the automatic values always apply.
13. **Follow-ups far in the future.** The dashboard lists every open follow-up, overdue first, then the rest by date, with a "due soon" tag for the next 7 days. The panel scrolls if the list is long.
14. **Where a deal lands when its stage changes in the edit form** (or anywhere other than the board): at the top of its new column, the same as a deal added from a column.
15. **Tests and a running app share a machine.** The end-to-end tests start their own backend on port 8001 and frontend on port 5174, with their own database, so they can run while `npm run dev` is running.
16. **What the pie chart shows.** Revenue won in the last 12 months by the organization's industry. It uses the same Won deals and 12 months as the revenue line chart (R6.2), so the pie's total always equals that chart's total. The four biggest industries get their own slice. Everything else, including deals with no organization or an organization with no industry, goes into "Other". Industry is free text, so values are grouped after trimming spaces and ignoring case ("retail" and "Retail " count as one).
17. **Dark surfaces follow the brand skill to the letter.** The page is `#04232E` and panels and cards are pure black `#000000`. The sidebar, the dashboard summary band, toasts and tooltips (the sidebar's, the toggles' and the charts') stay Midnight in both modes, so in dark mode they sit slightly lighter than the page.
18. **Colour names and colour roles.** Midnight was both "the body text colour" and "a fill". Dark mode needs those apart, so roles that change with the mode have their own tokens (`ink`, `ink-muted`, `line`, `page`, `panel`, the `-ink` shades, the Won and Lost stage colours, the danger fill). Brand colours used as fills (Sea Green, Marigold, Coral, Cerulean, Raspberry, Midnight) keep one value in both modes, and text on them stays Midnight or white as the brand skill says. In light mode every role token has the same value as the colour it replaced, so light mode looks exactly as before.
19. **Where the mode is remembered.** In the browser's `localStorage`, not the database. It is a preference of the screen, not business data, so `npm run seed` doesn't reset it, and another browser on the same computer starts in light mode.
20. **Whether the sidebar is expanded is remembered the same way.** In `localStorage` under `accountable-sidebar`, as `expanded` or `collapsed`. Anything else, or nothing saved, means expanded. Like the mode, it belongs to the screen, so `npm run seed` doesn't reset it.
21. **No breadcrumb, and "Add deal" buttons only where they add something.** There is no breadcrumb anywhere in the app. The sidebar marks the current section, and each page's own heading names what is on it. The top bar's "Add deal" is the general way to add a deal from any page, so the Deals table has no "Add deal" button of its own. The organization page's "Add deal" (which fills in that organization) and each pipeline column's "+ Add deal" (which fills in the stage) stay, because they carry something the top bar's button doesn't.

## Requirements

Numbered so tests and status notes can point at them.

### R1. Running the app

- R1.1 `npm run dev` starts the backend (FastAPI on `127.0.0.1:8000`) and the frontend (Vite on port 5173, listening on `127.0.0.1` and `localhost`, local machine only) together. It works on Mac, Linux and Windows and needs no internet connection.
- R1.2 Opening `http://127.0.0.1:5173` (or `http://localhost:5173`) lands on the dashboard.
- R1.3 On first start, with no database file, the backend creates the database and fills it with sample data.
- R1.4 Every change is saved at once in a local SQLite file (`backend/data/accountable.db`), so it's still there after a browser refresh and after a restart.
- R1.5 `npm run seed` deletes all data and reloads the sample data. It works while the app is running; reload the page after.
- R1.6 `npm test` runs the frontend unit tests, the backend tests and the end-to-end tests. It runs all three even if one fails, prints a summary, and exits non-zero if any failed. Tests use their own database file and never touch the real one.
- R1.7 The API answers only to the host names `127.0.0.1` and `localhost` (set by `ACCOUNTABLE_ALLOWED_HOSTS`). Any other host name gets a 400, so a website using DNS rebinding can't reach the data while the app runs.

### R2. Records and rules

Fields marked * are required.

| Record | Fields |
|---|---|
| Organization | name*, website, industry, notes |
| Contact | name*, email, phone, job title, organization (optional), status* (`lead`, `qualified`, `customer`) |
| Deal | name*, organization (optional), main contact (optional), stage* (`new`, `qualified`, `proposal`, `negotiation`, `won`, `lost`), value* (USD, 0 or more, whole cents), probability (0 to 100, whole number), close date, position (order within its column) |
| Activity | type* (`note`, `call`, `email`), contact and/or deal (at least one*), description*, occurred at* (date and time), follow-up date, done (yes/no) |
| Stage event | deal, from stage, to stage, occurred at (made by the system only) |

A lead is a contact with the lead status, so there's no separate list of leads. An organization has many contacts and many deals. An activity linked to both a contact and a deal shows on both timelines.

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
- R2.10 The server checks the required fields and value ranges and answers with a clear error for each field. The forms show the same rules before sending. A deal value with more than 2 decimal places is refused, not rounded (float noise such as `0.1 + 0.2` still counts as 30 cents).

### R3. Tables (Organizations, Contacts, Deals)

- R3.1 Each table has a search box that matches as you type, ignoring case, against the main text columns. Organizations match on name, industry and website. Contacts match on name, email, phone, job title and organization name. Deals match on name, organization and contact.
- R3.2 Clicking a column heading sorts by that column. Click again to reverse, and a third click clears the sort. Stage sorts in pipeline order (New to Lost) and contact status in the order lead, qualified, customer, not alphabetically. Money and numbers sort as numbers.
- R3.3 An "Add" button opens a form in a side panel (a drawer). The Organizations and Contacts tables each have one. The Deals table has none: the top bar's "Add deal" (R8.1) opens the same drawer (concern 21).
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
- R4.4 **Timeline:** activities and stage events, newest first. Each item shows its type icon, its description, the related record (for example "with Dana Lee" on a deal page) and when it happened. An activity with a follow-up shows the date, plus a "Done" checkbox and an overdue or due-soon tag. Activities have Edit and Delete. If a delete or "Done" fails, a toast says so, and the delete box stays open to try again.
- R4.5 **Log activity** form: type, description, occurred at (defaults to now), an optional follow-up date, and the related contact and deal. The page's own record is filled in already, and the other one can be added.
- R4.6 The record's name is the page's heading and names the browser tab ("Harbor Health · Accountable"). There is no breadcrumb (concern 21).

### R5. Pipeline board

- R5.1 There is one column per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost.
- R5.2 A card shows the deal name, the organization, the value, the probability and the close date. A late card gets a Raspberry "Late" pill and a Raspberry date.
- R5.3 Dragging a card to another column changes its stage and applies R2.2. Dragging within a column changes its place. A card can be dropped at any position, and it stays there after a refresh. Letting go of a card outside the board puts it back where it was. The board shows a move at once and saves moves one at a time, in the order they were made, so several quick moves end on the server in the same order as on screen.
- R5.4 The board header shows the **total value and expected revenue of open deals** (New to Negotiation), the open deal count and the late count, with the same stacked "pipeline by stage" bar as the dashboard (R6.4) and a short keyboard hint for R5.6. Each column header shows its count, total value, expected revenue and a small bar of expected revenue as a share of the column's value. All of them update the moment a card is dropped, before the server replies (an optimistic update). If the save fails, only that card goes back and an error toast shows; other moves made meanwhile are left alone.
- R5.5 Each column has a "+ Add deal" button that opens the deal form with that stage already chosen. The new deal goes to the top of the column.
- R5.6 Dragging also works with the keyboard (focus a card, press Space, use the arrow keys, press Space to drop). Left and right move to the next column in stage order.
- R5.7 `/pipeline#{stage}` scrolls to that stage's column.

### R6. Dashboard

- R6.1 **Headline tiles:** open pipeline value, expected revenue (open deals), won this month (with the change against last month), and follow-ups overdue.
- R6.2 **Revenue won, last 12 months** (line chart): revenue from Won deals by the month of their close date. It covers 12 months, up to and including the current month, and months with nothing won show as 0.
- R6.3 **Deals won and lost per month** (bar chart): the same 12 months, a Won series next to a Lost series.
- R6.4 **Pipeline by stage** (the pipeline visual): one stacked horizontal bar across the panel, split into the four open stages in stage colours, each part as wide as its share of open value. Under it, one entry per stage: name, deal count, share in %, total value and expected revenue.
- R6.5 **Sales funnel:** for each stage from New to Won, the value that reached that stage or went further (concern 7). Drawn as centred tapering bars, with the share carried on between stages shown as a percentage.
- R6.6 **Follow-ups:** every open follow-up (not done), overdue ones first (Raspberry "Overdue" tag), then the rest by date, with a Marigold "Due soon" tag on those due within 7 days (concern 13). Each one has a "Done" checkbox and a link to its contact or deal. Marking one done shows a toast with Undo. The panel scrolls when the list is long.
- R6.7 **Recent activity:** the 10 most recent activities and stage events across all records, each linked to its record.
- R6.8 All figures come from the server's `/api/dashboard` answer, so they match the data, and they refresh after any change. A deal marked Won or a new follow-up shows up as soon as you go back to the dashboard.
- R6.9 **Revenue won by industry** (a donut chart, concern 16): up to four industry slices plus "Other", in the chart series colours (Sea Green, Marigold, Coral, Cerulean) with `--color-chart-other` for Other: Sea Mist in light mode (Slate failed the colour check next to Cerulean on white), a neutral dark grey `#5C5C5C` in dark mode (Sea Mist would be the brightest slice on black, and Slate failed the same check next to Cerulean on black, 12.6 against a floor of 15; the grey scores 16.2). The centre shows the total. A legend beside it lists each slice with its value and share in %. Hovering a slice or a legend row highlights the slice and shows its name, value and share in the centre.
- R6.10 **The dashboard is a way into the app, not only a report:**
  - The sidebar (R8.6) goes to every page (Dashboard, Pipeline, Deals, Contacts, Organizations) on one click, with the current page marked.
  - The open pipeline and expected revenue tiles open the pipeline board, and "won this month" opens it at the Won column. The overdue tile scrolls to the follow-ups panel.
  - Each part of the "pipeline by stage" bar, and each stage entry under it, opens the board at that stage's column (`/pipeline#proposal`).
  - Deal and contact names in follow-ups and recent activity link to their record pages.
  - The line and bar charts show a tooltip on hover with the month and its figures.
- R6.11 The summary band greets by time of day ("Good morning", "Good afternoon" or "Good evening", with no name, as there are no user accounts) and its tagline says how many deals are late.

### R7. Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts.

- R7.1 12 organizations across at least 6 industries (for example Software, Manufacturing, Healthcare, Retail, Logistics, Education, Finance).
- R7.2 About 40 contacts, with leads, qualified contacts and customers all present. Most belong to an organization, and a few don't.
- R7.3 About 45 deals in every stage. Won and Lost deals are spread over the past 12 months, with more won in recent months and none of the 12 months empty, so the line chart has a shape. Open deals close over the next 3 months. Around 4 open deals are late.
- R7.4 About 80 activities, mixing notes, calls and emails, some linked to both a contact and a deal. There are around 5 overdue follow-ups, around 6 due within a week, and some marked done.
- R7.5 Stage events for deals that have moved, so timelines and recent activity have entries.
- R7.6 All dates are worked out relative to the day the seed runs (concern 6). Names and companies are made up and don't name real businesses.

### R8. Everywhere

- R8.1 **Top bar** on every page: a "Search everything" box that finds organizations, contacts and deals and opens the chosen one, a light/dark toggle (R8.5), and an "Add deal" button that opens the deal form from any page.
- R8.2 Saves, moves and "Mark done" are confirmed with short toasts. Errors from a failed save are shown, never swallowed.
- R8.3 There are no errors in the browser's console on any page.
- R8.4 An unknown address shows a not-found page.
- R8.5 **Light and dark mode.** Light mode is the default. A toggle in the top bar switches the whole app at once: every section, record page, drawer, dialog, toast, chart and the not-found page. The choice is saved in the browser (concern 19) and is in force after a reload or restart, with no flash of the other mode while the page loads. If nothing is saved, or the saved value isn't `light` or `dark`, the app opens in light mode. If the browser won't save, the toggle still works until the page is closed. The device's own dark mode setting is not followed.
- R8.6 **Sidebar.** A Midnight sidebar on the left of every page links to the five sections (Dashboard, Pipeline, Deals, Contacts, Organizations), with the current one marked. A toggle at its foot switches it between expanded (icons with their names) and collapsed (icons only, each with its name as a tooltip). It opens expanded the first time, and after that as it was last left, after a reload or restart too (concern 20). Expanding or collapsing is a short smooth slide, and the page beside it narrows or widens with it, never sliding under it. Every link works the same in both states, by mouse and by keyboard.

## Look and feel

Taken from the brand skill. Light mode (the default) and dark mode (R8.5), for screens 1280px wide and up. The design reference is mockup D in `docs/mockups/d-final/` (open `dashboard.html` in a browser; it is clickable). It shows light mode only; dark mode follows the tokens below, and the screenshots in `docs/changes/dark-mode/` show the dashboard and the pipeline in both modes.

### Colour tokens

The tokens are Tailwind theme variables, declared once in the `@theme` block of `frontend/src/styles/app.css`. Tailwind turns each `--color-*` variable into utility classes, so `--color-sea-green` gives `bg-sea-green`, `text-sea-green`, `fill-sea-green` and so on. The same value is also a plain CSS variable at runtime, so charts can use `var(--color-sea-green)`.

Dark mode is the attribute `data-theme="dark"` on `<html>`. One `[data-theme="dark"]` block, right after `@theme` in the same file, gives the dark value of each token that changes. Because the utility classes read the variables at runtime, `bg-panel` or `text-ink` switch by themselves: components never use `dark:` variants, hex values or their own per-mode colours. For a .NET reader: like a WPF `ResourceDictionary` swapped at runtime, where controls bind to resource keys (`DynamicResource`) and never to raw colours.

**Brand colours.** The same in both modes. Used as fills, chart marks and large text.

| Token | Value | Use |
|---|---|---|
| `--color-sea-green` | `#06D6A0` | Primary buttons (Midnight text), active nav marker, main chart series, stage New |
| `--color-marigold` | `#FFC145` | Second chart series, stage Qualified, "due soon" tag (Midnight text) |
| `--color-coral` | `#F78C6B` | Third series, stage Proposal, secondary call to action (Midnight text) |
| `--color-cerulean` | `#118AB2` | Information, stage Negotiation, fills and large text only |
| `--color-raspberry` | `#EF476F` | Late and overdue markers, chart marks |
| `--color-midnight` | `#073B4C` | Sidebar, summary band, toast and tooltip background; text on Sea Green, Marigold and Coral fills |
| `--color-sea-mist` | `#CDD8DB` | Text on the sidebar, band, toasts and tooltips (8.3:1 on Midnight) |
| `--color-slate` | `#4A6670` | The brand slate; replaces Tailwind's `slate` scale |
| `--color-white` | `#FFFFFF` | Text on Raspberry and Cerulean fills, highlights on the sidebar and band |

**Role tokens.** These change with the mode. Each light value is the colour the role used before dark mode, so light mode is unchanged. Contrast figures are against white / `#F0F4F5` in light mode and black / `#04232E` in dark mode.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-page` | `#F0F4F5` | `#04232E` | Page background, inputs, cards on the board |
| `--color-panel` | `#FFFFFF` | `#000000` | Panels, tables, column headers, drawers, dialogs |
| `--color-ink` | `#073B4C` | `#CDD8DB` | Body text and headings (dark: 14.4:1 / 11.2:1) |
| `--color-ink-muted` | `#4A6670` | `#9DB1B7` | Secondary text, form hints, chart axis labels (dark: 9.4:1 / 7.3:1) |
| `--color-line` | `#CDD8DB` | `#23434E` | Chart grid lines and cursor, checkbox outline, subtle dividers |
| `--color-sea-green-ink` | `#047A5C` | `#4EE3BB` | Links and Sea Green text (light 5.3:1; dark 13.0:1 / 10.1:1) |
| `--color-marigold-ink` | `#8A5A00` | `#FFD27A` | Marigold text (light 5.9:1; dark 14.8:1 / 11.5:1) |
| `--color-cerulean-ink` | `#0E7699` | `#5CC3E4` | Cerulean small text, focus ring (dark 10.4:1 / 8.1:1) |
| `--color-raspberry-ink` | `#C2264B` | `#FF8AA5` | Late or overdue text (dark 9.4:1 / 7.3:1) |
| `--color-danger` | `#C2264B` | `#C2264B` | Delete button and "Late" pill fills, with white text (5.7:1), same in both modes |
| `--color-stage-won` | `#073B4C` | `#CDD8DB` | Stage Won: dots, squares, pill tint |
| `--color-stage-lost` | `#4A6670` | `#7E98A0` | Stage Lost: dots, squares, pill tint |
| `--color-chart-other` | `#CDD8DB` | `#5C5C5C` | "Other" in the industry pie |
| `--color-scrim` | Midnight at 35% | Midnight at 70% | Overlay behind drawers and dialogs (dark: Midnight, not black, so a black dialog stands apart from the black panels behind it) |

Tailwind's default colours are switched off. Use only these tokens everywhere in the app. Use a role token wherever the colour should follow the mode (`text-ink`, not `text-midnight`, for body text); use a brand colour only for a fill, or for text sitting on a brand fill.

- Chart series order: Sea Green, Marigold, Coral, Cerulean, Raspberry.
- Panels use `--color-panel`, rounded (14px radius) and soft-shadowed, with no outline. These are theme variables too: `--radius-panel` and `--shadow-panel`, used as `rounded-panel shadow-panel`. The shadows (`--shadow-panel`, `--shadow-card`, `--shadow-lift`, `--shadow-drawer`, `--shadow-toast`) are role tokens as well: Midnight-tinted in light mode (`--shadow-panel` is `0 1px 2px rgb(7 59 76 / 6%), 0 8px 24px rgb(7 59 76 / 6%)`), black and stronger in dark mode, where the black panel against the `#04232E` page does most of the separating. Tailwind copies a theme shadow's value into its class, so each `--shadow-*` theme variable points at a plain runtime variable (`--shadow-panel: var(--elevation-panel)`), and the light and dark blocks set the `--elevation-*` values; a shadow class then follows the mode like a colour class does. Panels are separated by shadow, surface colour and space, never by thin borders or a border on one edge.
- Dark mode also sets `color-scheme: dark` on `<html>`, so native `<select>` lists, date pickers and scrollbars draw dark too.
- No gradient fills, except a very light fade under the revenue line chart.

### Type

- **Instrument Sans** for headings and body text. **JetBrains Mono** for numbers, money and dates in tables, cards and tiles, with tabular figures so columns line up. Chart axis labels use the body font. **Instrument Serif** is used once, for the tagline under the dashboard greeting.
- The fonts are bundled through `@fontsource` npm packages, so they work offline with no Google Fonts call. They are set as the theme's `--font-sans`, `--font-serif` and `--font-mono`. Numbers use `font-mono tabular-nums`.
- Scale: page title 28/36 semibold, section title 18/26 semibold, body 14/22, small 12/16. Tile figures are 32px JetBrains Mono. Only `body` is set to 14px, not `html`, because Tailwind's sizes are in rem.

### Layout

- **Sidebar** (R8.6): a full-height Midnight column, fixed to the left of the page and never scrolling with it. Midnight in both modes, separated from the page by colour alone, with no border or edge line.
  - **Expanded, 220px wide.** On top, the Sea Green "A" mark (40px, 12px radius) with "Accountable" beside it in white, 16px semibold. Then one row per section: a 20px Lucide icon and the full name side by side, 14px medium, Sea Mist on Midnight. The names are Dashboard, Pipeline, Deals, Contacts and Organizations. Rows are 44px tall with a 12px radius, 12px padding at the sides, 12px between icon and name, and 6px between rows.
  - **Collapsed, 72px wide.** The "A" mark alone, then the same icons centred in 48px squares with a 12px radius. Each icon has its full name as a Midnight tooltip on the right, shown on hover and on keyboard focus. When expanded the names are on screen, so there are no tooltips.
  - **The current section**, in both states: white text on a lighter Midnight tint (`bg-sea-mist/12`), with its icon in Sea Green. Other rows get a fainter tint (`bg-sea-mist/8`) on hover. Keyboard focus shows the Cerulean focus ring.
  - **The toggle** sits at the foot of the sidebar, in the same row shape as the links: a Lucide `PanelLeftClose` icon with "Collapse" beside it when expanded, a `PanelLeftOpen` icon alone when collapsed. Its accessible name and tooltip say what it does ("Collapse sidebar" / "Expand sidebar"), and it carries `aria-expanded`.
  - **The motion:** the sidebar's width eases between 220px and 72px over 200ms (`ease-out`). The names and "Accountable" fade out quickly as it closes and fade in after it opens, and never wrap or spill past the edge while it moves. Icons keep the same left position in both states, so they don't jump. The main area is the sidebar's flex neighbour, so it narrows and widens with it in step. The board follows at once; the revenue line and won/lost bar charts wait until the slide has ended (Recharts `debounce` of 250ms) and redraw once, because redrawing on every frame halved the frame rate. Meanwhile each chart is clipped to its own box, so it never reaches over the panel beside it. With the device's "reduce motion" setting on, the change is instant.
  - At the 1280px minimum screen width, the expanded sidebar leaves 1060px for the page. The pipeline's six columns scroll sideways as before. Two dashboard parts change their layout when there isn't room for them (see Dashboard below); wider screens look the same as before.
- **Top bar** on every page: the search box on the left; on the right, the light/dark toggle and the primary "Add deal" button. The toggle is a round icon button on the panel colour, with a Lucide moon in light mode and a sun in dark mode. Its label says what it does ("Switch to dark mode" / "Switch to light mode"), as a tooltip and as its accessible name, and it carries `aria-pressed` (pressed when dark). The main area has 28px to 32px padding, with panels below on the page background.
- **Dashboard, top to bottom:**
  1. A Midnight summary band (22px radius): the date, the greeting, the Instrument Serif tagline, and the four headline tiles (R6.1) as lighter Midnight tiles with Sea Mist labels, white figures and a coloured dot per tile. Four tiles in a row need about 760px; when the tile area is narrower (a container query, `@min-[760px]`), they go two by two, so no figure spills out of its tile.
  2. Pipeline by stage (R6.4), full width.
  3. Revenue won line chart (3/5) beside revenue won by industry (2/5, R6.9). The donut and its legend sit side by side when the panel has 470px or more inside (`@min-[470px]`), and otherwise the legend goes under the donut, so the industry names never get squeezed out.
  4. Deals won and lost beside the sales funnel (half and half).
  5. Follow-ups beside recent activity (half and half).
- **Pipeline:** a summary panel with the open totals and the stacked stage bar (R5.4), then six columns that scroll sideways if the window is narrow. Each column has a header panel (stage-colour square, name, count pill, value, expected, small bar), an "Add deal" button, then panel-coloured cards on the page background. A card shows name, organization, value, probability and close date as small mono chips. A late card swaps the date chip for a Raspberry "Late" pill and adds "Was due {date}" in Raspberry. While dragging, a Sea Green slot shows where the card will land, and the floating card is tilted. After a drop the floating card glides onto the card's new place in 160ms, and the card under it can be picked up again during that glide. A card picked up with the keyboard gets a Cerulean ring.
- **Feedback:** short toasts (bottom right, Midnight) confirm moves ("Dock scheduling moved to Negotiation. Probability is now 80%."), adds and "Mark done", with Undo on "Mark done".
- Forms open in a right-hand drawer, 480px wide. Delete confirms are a centred dialog. Selects are native `<select>` elements styled to the brand; checkboxes and dialogs are Radix.
- Stage and status pills: rounded, with a tinted background in the stage colour at 18% (for example `bg-sea-green/18`) and `ink` text, plus a solid dot in the full stage colour. Won and Lost use `--color-stage-won` and `--color-stage-lost`.
- **Dark mode** keeps the same layout, type, sizes and spacing; only the colour tokens change. The sidebar, the summary band, toasts and tooltips stay Midnight. Charts read every colour from the tokens: series and stage colours are the same in both modes, while axis labels, grid lines and "Other" in the pie follow the role tokens; chart tooltips are Midnight in both modes, like the other tooltips. The light fade under the revenue line fades to transparent, so it works on both panel colours.

### Words

Plain business English, short labels, no jargon, no exclamation marks. Examples: "Add deal", "Log activity", "Mark done", "Delete contact?", "No deals match "acme"." Money is always shown with `$`.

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
scripts/test-all.mjs    `npm test`: runs the three suites and prints a summary
scripts/check.mjs       `npm run check`: formatting, lint, types, secrets and tests, then a summary
scripts/hooks/          Claude Code hooks: stop-check.mjs (check:quick when a turn ends), protect-env.mjs (no .env edits)
lefthook.yml            git pre-commit hook: format the staged files, then lint, types and gitleaks
eslint.config.mjs, .prettierrc.json, .gitleaks.toml   check settings (ruff and ty are in pyproject.toml)
shared/
  rule-cases.json       late / expected-revenue cases read by both pytest and Vitest
backend/
  accountable/
    main.py             create_app(): builds the FastAPI app, adds the host check, includes each area's routers; `app = create_app()`
    settings.py         reads environment variables once (database path, allowed hosts, later the Supabase URL)
    db.py               engine from settings, shared metadata, get_connection() and the `DbConnection` type routers take; SQLite PRAGMA only when SQLite
    clock.py            today() and now(), the one source of "today"
    errors.py           NotFound and FieldError, turned into 404 and per-field 422 answers
    seed.py             `python -m accountable.seed`: recreates the tables and loads each area's sample data
    export_openapi.py   writes the OpenAPI schema to a file, for the frontend's generated types
    crm/                the CRM business area (future areas, such as invoicing, sit beside it)
      tables.py         organizations, contacts, deals, activities, stage_events
      rules.py          stage probabilities, late check, expected revenue
      schemas.py        Pydantic request/response models
      services/         organizations.py, contacts.py, deals.py, activities.py, timeline.py, dashboard.py, common.py
      routers/          one per resource
      sample_data.py    sample data generator, dates relative to today
  tests/                pytest, mirroring the package (tests/crm/...)
  data/                 accountable.db (git-ignored)
frontend/
  index.html            page shell; a small inline script applies the saved mode before the app loads
  openapi.json          exported backend schema (committed)
  src/
    app/                routes, layout (Sidebar, TopBar, GlobalSearch, ThemeToggle), query client
    components/ui/      generic brand-styled parts: Button, Panel, Pill, Drawer, ConfirmDialog, DataTable, Field, Money, Tip (the Midnight tooltip) and others
    lib/                cn(), money/date formatting, api.ts (typed client), api-types.ts (generated), afterDelete.ts, theme.ts (read, apply and save the mode), sidebar.ts (read and save expanded or collapsed), pageTitle.tsx (a record page names the browser tab)
    features/
      organizations/    pages, form, drawer, delete dialog, query hooks
      contacts/         pages, form, drawer, delete dialog, query hooks
      deals/            pages, form, drawers, delete dialog, query hooks, rules.ts, stages.ts, StageShareBar
      activities/       ActivityForm, Timeline, follow-up tags, query hooks
      pipeline/         PipelinePage, Column, DealCard, BoardSummary, board.ts, collision.ts
      dashboard/        page and its panels, words.ts
    styles/             app.css (Tailwind import, @theme brand tokens, base styles)
e2e/                    Playwright tests + playwright.config.ts
```

- **Grouped by business area, layers inside.** Code is grouped by area first (`crm/` in the backend, `features/` in the frontend), with tables, rules, schemas, services and routers inside each area. For a .NET reader: each area is like its own namespace in a modular monolith (`Accountable.Crm`), instead of one project with shared `Controllers/`, `Services/` and `Models/` folders. A new area is a new folder plus one line in `create_app()`.
- **Dependency direction.** Areas use the shared core (`settings`, `db`, `clock`, `errors`); the core never imports an area. In the frontend, `components/ui/` and `lib/` never import from `features/`.
- **No extra layers.** No repository interfaces, generic base services, dependency-injection containers or API versioning. Services are plain functions that take a connection.

### Backend

- **Database:** SQLite through SQLAlchemy Core (`Table` objects, `select()`/`insert()`/`update()`/`delete()`, with no raw SQL). Foreign keys are switched on with `PRAGMA foreign_keys=ON` in a SQLAlchemy `connect` event; this connection setting is the one SQL string allowed. The path comes from `ACCOUNTABLE_DB_PATH`, defaulting to `backend/data/accountable.db`, and is read only in `settings.py`. Queries stay portable for a later move to Supabase (Postgres): no SQLite-only SQL functions (for example, the dashboard groups by month in Python, not with SQLite's `strftime`).
- **Tables:**
  - `organizations(id, name, website, industry, notes, created_at, updated_at)`
  - `contacts(id, name, email, phone, job_title, organization_id → organizations ON DELETE SET NULL, status, created_at, updated_at)`
  - `deals(id, name, organization_id → SET NULL, contact_id → contacts SET NULL, stage, value_cents INTEGER, probability INTEGER, close_date DATE NULL, position INTEGER, created_at, updated_at)`
  - `activities(id, type, contact_id → contacts SET NULL, deal_id → deals SET NULL, description, occurred_at, follow_up_date NULL, done BOOLEAN, created_at, updated_at)` with a check that at least one of `contact_id` and `deal_id` is set
  - `stage_events(id, deal_id → deals ON DELETE CASCADE, from_stage, to_stage, occurred_at)`
- **Delete rules (R2.6 to R2.8)** are done in one transaction in the service layer. First, delete the activities whose only link is the record being deleted. Then delete the record and let `SET NULL` clear the other links. The check constraint makes sure no activity is ever left linked to nothing.
- **Money** is stored as integer cents, so totals never pick up floating-point errors. The API sends `value` as a number of dollars with up to 2 decimals.
- **Position** is a whole number per stage column, where 0 is the top. A move renumbers the source and target columns in one transaction.
- **Host check:** `TrustedHostMiddleware` with the hosts from `settings.allowed_hosts()` (R1.7).
- **Schema setup:** `metadata.create_all()` on startup, then seed if the tables are empty. No migrations tool yet; Alembic is added before real data moves to Supabase.

### API

All JSON, under `/api`. Errors use FastAPI's standard 422 body for validation and 404 for missing records.

| Method and path | Purpose |
|---|---|
| `GET /health` | Health check. |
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
- Every deal in a response carries the computed `expected_revenue` and `is_late`, so the frontend never works these out on its own for display. The board's optimistic totals use the same rules in `frontend/src/features/deals/rules.ts`, tested against the same cases as the backend (`shared/rule-cases.json`).
- **Frontend types come from the backend.** `npm run gen:types` exports FastAPI's OpenAPI schema to `frontend/openapi.json` and turns it into TypeScript types with `openapi-typescript`. The frontend calls the API through `openapi-fetch`, so a request or response that doesn't match the backend fails the type check. For a .NET reader: like generating a typed C# client from Swagger with NSwag. A pytest test fails if `frontend/openapi.json` is out of date.

### Frontend

| Need | Library |
|---|---|
| Routing | React Router |
| Server data, cache, optimistic updates | TanStack Query |
| Tables (search, sort) | TanStack Table |
| Charts | Recharts (`LineChart`, `BarChart`, `PieChart` with an inner radius for the donut, `Tooltip`) |
| Drag and drop board | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Forms and validation | React Hook Form + Zod |
| Dialogs, drawers, checkboxes, tooltips | Radix UI primitives |
| Toasts | Sonner |
| Icons | Lucide |
| Dates | date-fns |
| Styling | Tailwind CSS v4 (`tailwindcss`, `@tailwindcss/vite`) |
| API types and typed fetch | `openapi-typescript` (generates types), `openapi-fetch` (typed client) |
| Joining conditional classes | `clsx` + `tailwind-merge` (one `cn()` helper in `lib/`) |
| Fonts | `@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono` |

- **Styling uses Tailwind CSS v4**, added through the `@tailwindcss/vite` plugin, so there is no `tailwind.config.js` and no PostCSS setup. `styles/app.css` holds `@import "tailwindcss";`, the `@theme` block with every brand token, and a few base styles.
- Components style themselves with utility classes in their JSX, for example `<div className="rounded-panel bg-panel p-6 shadow-panel">`. For a .NET reader: like Bootstrap's `p-3` or `text-muted`, but generated from our own theme, with only the classes actually used ending up in the build.
- Repeated looks (buttons, pills, panels, inputs) live in small React components such as `Button`, `Pill` and `Panel`, not in copied class lists. `cn()` merges a component's classes with extra ones passed in.
- Only theme colours (`bg-sea-green`, `text-raspberry-ink`, and so on), never raw hex values or Tailwind's default palette, in components. No thin borders and no gradient utilities. No `dark:` variants either: a colour that should follow the mode uses a role token (see Colour tokens).
- **Light and dark mode** (R8.5). The mode is the `data-theme` attribute on `<html>` (`dark`, or absent for light), saved under the `localStorage` key `accountable-theme` as `light` or `dark`. A few lines of inline script in `index.html` read the key and set the attribute before the first paint, so a reload never flashes the wrong mode. `lib/theme.ts` holds the same read, plus apply and save, for the app; `ThemeToggle` in the top bar flips the mode through it. Reading or saving never throws: a blocked or broken `localStorage` means light mode at start and a toggle that lasts until the page closes. No new dependency. For a .NET reader: `localStorage` is a small per-site key/value store in the browser, a bit like user-scoped `Settings.Default` in a desktop app.
- **Sidebar state** (R8.6, concern 20). `lib/sidebar.ts` reads and saves `accountable-sidebar` and, like `theme.ts`, never throws: a blocked `localStorage` means expanded at start and a toggle that lasts until the page closes. `Sidebar` reads the saved value when it first renders, so it never draws in one state and then jumps to the other; unlike the mode, this needs no inline script in `index.html`, because nothing else is on screen before React draws. The width change is a CSS transition on the sidebar's width, with `motion-reduce:transition-none` for the reduce-motion setting. No new dependency.
- Radix UI parts are styled with Tailwind classes, using `data-[state=open]:` variants for open and closed states.
- Recharts draws SVG, so chart colours are passed as `var(--color-sea-green)` and so on, read from the same theme.
- Routes: `/` (dashboard), `/pipeline`, `/deals`, `/deals/:id`, `/contacts`, `/contacts/:id`, `/organizations`, `/organizations/:id`, plus a not-found page for anything else.
- After any save, the related queries are refreshed (invalidated), so tables, record pages and the dashboard stay in step. After a delete, everything except the deleted record's own queries is refreshed (`lib/afterDelete.ts`), so an open page doesn't fetch a record that is gone.
- The pipeline keeps a local copy of the columns while dragging. On drop it updates the columns and totals at once and calls `POST /deals/{id}/move`. On failure it puts back only that card (`putBack` in `board.ts`) and shows a toast. The stage rules are applied to the deal as it was when the drag began, so dragging a card out and back keeps its own probability and close date. The collision rule (`collision.ts`) falls back to the nearest column only for the keyboard or a pointer still inside the board.

### Commands

| Command | What it runs |
|---|---|
| `npm run dev` | `predev`: `uv sync`. Then `concurrently` runs `uv run uvicorn accountable.main:app --host 127.0.0.1 --port 8000 --reload` and `npm run dev -w frontend`. |
| `npm run seed` | `uv run python -m accountable.seed --reset` |
| `npm run gen:types` | `uv run python -m accountable.export_openapi frontend/openapi.json`, then `openapi-typescript` writes `frontend/src/lib/api-types.ts`. Run after any API change. |
| `npm test` | `scripts/test-all.mjs`: the unit, API and end-to-end suites in turn, then a summary. |
| `npm run test:unit`, `test:api`, `test:e2e` | One suite at a time. The unit (Vitest) and API (pytest) suites measure coverage and fail below 80%. |
| `npm run check` | `scripts/check.mjs`: every check in turn, then a summary; fails if any failed. Prettier and ESLint (frontend and `e2e/`), `tsc` (frontend), `ruff format --check`, `ruff check` and `ty` (backend), gitleaks (git history and working folder), then `npm test`. |
| `npm run check:quick` | The same, with the unit and API suites in place of `npm test`, so no end-to-end tests. |
| `npm run format` | Prettier and `ruff format` fix the formatting. |
| `git commit` | The lefthook pre-commit hook (installed by `npm install` through `prepare`) formats the staged files with Prettier and `ruff format` and stages the result, then runs ESLint and `ruff check` on the staged files, `tsc` and `ty` on the whole project, and `gitleaks git --pre-commit --staged`. No tests. `git commit --no-verify` skips it. |

**Claude Code hooks** (`.claude/settings.json`). Stop: `scripts/hooks/stop-check.mjs` runs `npm run check:quick` when Claude finishes a turn. On failure it blocks the stop once with the output (`decision: "block"`); when `stop_hook_active` says Claude is already continuing because of this hook, it lets Claude stop, so it cannot loop. PreToolUse: `scripts/hooks/protect-env.mjs` denies Edit, Write, MultiEdit and NotebookEdit on a file named `.env` (not `.env.example`), and Bash or PowerShell commands that write, move, copy over or delete one, where `.env` stands as a path. For a .NET reader: a pre-commit hook is like a gated check-in, and the Claude Code hooks are like build events around each step.

**Check rules.** ESLint uses the recommended sets of `typescript-eslint`, `eslint-plugin-react-hooks` and `eslint-plugin-jsx-a11y` (config in `eslint.config.mjs`), with Prettier's clashing rules off. The React Hooks and accessibility sets apply to `frontend/src` only, since `e2e/` has no React code. In `e2e/`, `no-empty-pattern` allows `{}` as a parameter, because Playwright requires an object pattern as a fixture's first argument (agreed 2026-12-07). Warnings, such as TanStack Table's `incompatible-library` notice for the React Compiler (not used here), are shown but don't fail the check. Ruff uses its default rules plus `C901` (config in `pyproject.toml`). Both cap cyclomatic complexity at 15 per function. Line width is 120 for both formatters. gitleaks uses `.gitleaks.toml`: the default rules, skipping the git-ignored `.env`, dependency, build and data folders. gitleaks must be on the PATH (Windows: `winget install Gitleaks.Gitleaks`). For a .NET reader: ESLint and ruff are like Roslyn analyzers whose errors fail the build, Prettier and `ruff format` like `dotnet format`, and `tsc` and `ty` like the compiler's type check.

### Tests

- **Backend (pytest):** stage rules (probability reset, manual probability kept, close date on Won/Lost, stage events), the delete rules with shared activities, move and reorder, timeline, dashboard figures against a small known data set (12-month buckets, funnel, overdue, industry grouping with top four plus Other and its total equal to the 12-month revenue), validation errors including whole cents, the host check, the seed, and the committed `frontend/openapi.json` matching the app. Each test gets a fresh temporary database and an app from `create_app()`.
- **Frontend (Vitest):** component tests render pages with the real API client against a fake backend (`frontend/src/test/`: `fakeApi` routes, `renderPage`/`renderApp`, typed sample records), covering every page, drawer, dialog, the shell (no breadcrumb; the sidebar's links, current-section mark, collapse and expand, tooltips only when collapsed, and the saved state, including an unknown or unreadable value falling back to expanded) and global search, the Deals table having no "Add deal" button of its own, the board (keyboard and pointer moves, rollback) and the dashboard charts; plus money and date formatting, late and expected-revenue rules, follow-up tags, board moves and failed-move rollback, the collision rule, table search and sort, forms, the confirm dialog, dashboard wording, refreshing after a delete, and the theme (light by default, the toggle sets and saves the mode, an unknown or unreadable saved value falls back to light, and the inline start-up script in `index.html` run against the same cases). Two tests guard the colour tokens: `styles/tokens.test.ts` reads `app.css` and checks every role token has a dark value, the light values equal the colours they replaced, and the contrast floors in both modes; `styles/usage.test.ts` scans the source for `dark:` variants, raw colours and colour names used where a role token is meant.
- **End to end (Playwright Test, installed Chrome via `channel: "chrome"`):** starts the backend on port 8001 with `ACCOUNTABLE_DB_PATH` pointing at a test file that is reseeded before the run, plus the frontend on port 5174 (with its own Vite cache folder, `ACCOUNTABLE_VITE_CACHE_DIR`) proxying to it (concern 15). Covers: dashboard loads with data; add, search, sort, edit and delete on each table, surviving a reload; contact status filter; record pages show linked records; drag between and within columns, surviving a reload, with totals changing; a drop outside the board puts the card back; add a deal in a column; log an activity and follow-up and see it on the timeline and dashboard; mark it done; a failed timeline action shows a toast; every sidebar link opens its page, expanded and collapsed; the sidebar is 220px and 72px wide and the main area starts where it ends; tooltips show only when collapsed; at 1280px with the sidebar expanded, no tile figure spills out of its tile, the industry legend keeps its names and nothing is wider than the main area; the collapsed sidebar is still collapsed after a reload; no page shows a breadcrumb; dashboard tiles and stage-bar parts open the board at the right column; the industry pie shows and its centre changes on hover; the app opens in light mode, the top-bar toggle switches it to dark and back, and dark mode is still on after a reload; reset brings back the sample data; no console errors on any page.

## How a change is checked

1. Someone non-technical can start Accountable with the documented commands, open it in a browser and land on the dashboard, with data on every screen.
2. `npm run check` passes (it includes `npm test`).
3. Someone has used the changed parts end to end in a real browser, the way a salesperson would: each affected screen checked by eye, with no errors in the browser's console. Passing tests is necessary, but it isn't enough.
4. Every screen is sharp, modern and professional, and follows the brand, in both light and dark mode.
