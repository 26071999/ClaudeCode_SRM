This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React, Vite and Tailwind CSS v4, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API. The backend keeps the data in a local SQLite database file, using SQLAlchemy Core with no raw SQL, and fills it with the sample data when the database is new.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

For now it runs locally. Later, Supabase will provide sign-in and the database, and the app will be deployed to Render.

Code is grouped by business area, so the CRM and later ERP areas stay apart: `backend/accountable/crm/` beside a small shared core (settings, database, clock), and `frontend/src/features/` beside shared `components/ui/` and `lib/`. Frontend API types are generated from the backend's OpenAPI schema (`openapi-typescript` and `openapi-fetch`), not written by hand. Database access stays portable (no SQLite-only SQL), so the later move to Supabase Postgres is a settings change plus migrations.

Styling uses Tailwind CSS v4, added through the `@tailwindcss/vite` plugin (no `tailwind.config.js`, no PostCSS setup). The brand colours, fonts, panel radius and shadow are Tailwind theme variables in one `@theme` block in `frontend/src/styles/app.css`. Components use only these theme classes, never raw hex values or Tailwind's default colours. No other CSS framework and no CSS Modules.

Fonts come from `@fontsource` npm packages (Instrument Sans, Instrument Serif, JetBrains Mono, as set by the brand skill), so the app makes no Google Fonts call and works offline.

Before the first run, install Node.js and uv once, then run `npm install`. There is no extra `npm start` wrapper for the MVP.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` runs `uv sync` first, then starts the backend (port 8000) and the frontend (port 5173) together
- `npm test` runs all the tests and fails if any test fails
- `npm run seed` resets the database to the sample data

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The end-to-end tests run in Chrome only for now; no other browsers. Google Chrome must be installed for `npm test` to pass. They start their own backend on port 8001 and frontend on port 5174, so they can run while `npm run dev` is running.

The tests use a database of their own, so running them never changes your data.
