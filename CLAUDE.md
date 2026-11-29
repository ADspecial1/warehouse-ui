# CLAUDE.md — Warehouse UI (React + TypeScript)

This repo is the UI half of a take-home assessment. The API lives in a separate repo (see its
CLAUDE.md for endpoints and error codes). An automated evaluator runs this repo, so the
"Evaluator contract" section is NON-NEGOTIABLE. Build in phases and stop after each.

## Stack
- Node 20 LTS (state it in README and `"engines"`; add `.nvmrc`).
- Vite + React 18 + TypeScript, MUI, React Router, TanStack Query, Recharts, Playwright.

## Evaluator contract
- `npm install`, `npm start` (= `vite`), `npm test` (= `playwright test`), `npm run build`.
- vite.config.ts: `server: { host: process.env.HOST || "127.0.0.1", port: Number(process.env.PORT) || 5173, strictPort: true }`.
- API base URL, resolved in vite.config.ts and injected via `define` as `__API_BASE_URL__`:
  `VITE_API_BASE_URL || API_BASE_URL || REACT_APP_API_BASE_URL || "http://127.0.0.1:8000"`.
  Strip any trailing slash.
- Playwright config:
  - testDir `tests/e2e`, Chromium project only, `workers: 1` (tests share one database), `retries: 0`.
  - `reporter: [["list"], ["json", { outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT_FILE || "test-results/results.json" }]]`
  - `use.baseURL: process.env.UI_BASE_URL || process.env.BASE_URL || "http://127.0.0.1:5173"`
  - NO `webServer` block. The evaluator starts both servers.
- Credentials come only from `EVAL_ADMIN_USERNAME`/`EVAL_ADMIN_PASSWORD`, `EVAL_AUDITOR_*`,
  `EVAL_TECHNICIAN_*`. If any is missing, throw a clear error at test start. Never hardcode them.
- `.env.example` with placeholders. `vercel.json` with an SPA rewrite to `/index.html`.

## App structure
- `src/api/client.ts`: fetch wrapper adding `Authorization: Token <t>`, parsing `{detail, code, errors}`
  into a typed `ApiError`. On 401 clear the session and redirect to /login.
- `src/auth/`: AuthContext, token in localStorage (documented XSS trade-off), `RequireRole` guard.
- Routes: `/login`, `/` (map), `/shuttle`, `/dashboard` (auditor, admin), `/users` (admin),
  plus a 403 page. Nav only shows links the role can use; guards protect direct URLs too.
- Layout: app bar with username + role chip + logout; drawer nav that collapses on mobile.

## Warehouse map
- 5×5 CSS grid. Columns A–E left to right, rows 1–5 top to bottom (documented). Column and row labels.
- Each cell is a `<button>` with `data-testid="cell-B2"`, `data-state="free|occupied|transfer"`,
  visible text (code + "Free" / pallet number) and an aria-label like "B2, occupied, pallet P-100".
- Green = free, red = occupied, A1 = neutral/blue with a "Transfer point" label and not selectable for
  load. Legend with colour swatches and text.
- Fits a 360px-wide screen (cells min ~56px, no horizontal page scroll).
- Data via TanStack Query with `refetchInterval: 4000` (meets the 5-second requirement); invalidate
  after mutations.
- Clicking an occupied cell opens a details panel (pallet number, barcode, item, quantity, loaded at,
  loaded by) with an Unload button for technician/admin and a confirmation dialog.
- Clicking a free cell, for technician/admin, opens the Load dialog with that destination preselected.
  A global "Load pallet" button also opens it.

## Load dialog
- Fields: pallet number, barcode, item name, quantity, destination (select of currently FREE storage
  locations). Client validation mirrors the API rules, but the server is the source of truth.
- Show field errors from the API inline. On 409 show the server message, refetch the map and keep the
  dialog open. On success close, show a success snackbar naming the pallet and location.
- Disable the submit button while pending (prevents double submits).

## Other pages
- Shuttle: identifier, status chip, battery with a progress bar and percentage text, last updated.
- Dashboard: stat cards (occupied, free, occupancy %, total quantity), a Recharts stacked bar chart of
  the 7-day history (occupied vs free) with a caption explaining the daily value definition,
  occupancy by row, oldest pallets table, recent movements table. `data-testid`s on stat values.
- Users (admin): table of users with role and active status; create user dialog (role limited to
  auditor/technician); change role; reset password; deactivate/reactivate with confirmation.
  Admin rows are read-only.

## Playwright tests (tests/e2e)
- `helpers.ts`: credentials from env, `loginAs(page, role)`, API helpers using `API_BASE_URL` (same
  fallback chain) to get a token, find a free location and unload leftovers in cleanup.
- Use unique pallet numbers/barcodes per run (timestamp suffix) and clean up in `afterEach`, so the
  suite is repeatable on the same database.
- Specs:
  1. auth: wrong password shows an error; each role logs in and sees the right nav items.
  2. technician: load into a free cell → cell becomes occupied with the pallet number → unload →
     cell is free again; details panel shows the right data.
  3. failures: loading a duplicate pallet number / into a just-occupied location shows the server error.
  4. auditor: no Load/Unload controls; direct API load call returns 403; dashboard counts match
     `/api/locations/`.
  5. admin: create a technician, log in as them, deactivate them, login then fails.
  6. multi-session: two browser contexts; a load in one appears in the other within 5 seconds.
  7. mobile: 390×844 viewport, map renders all 25 cells without horizontal scrolling.
- After running, write `TEST_RESULTS.md` with the command, date, and the real pass/fail/skip counts.
  Never fabricate results.

## Docs (repo root)
- README.md: overview, links to both repos and hosted URLs, runtimes, install/start/migrate/seed steps,
  env vars, test command and results, demo usernames (never passwords), known limitations.
- DESIGN.md: interpretation, architecture, data model, permissions matrix, workflows, validation and
  concurrency decisions, history chart meaning, trade-offs, deferred work.
- AI_USAGE.md: written by the human from what actually happened.

## Build phases (stop after each)
1. Vite scaffold, config/env handling, API client, auth + login + layout + route guards.
2. Warehouse map + details panel + load/unload dialogs.
3. Shuttle, dashboard, users pages.
4. Playwright config + helpers + specs; run against local API; write TEST_RESULTS.md.
5. README.md, DESIGN.md, .env.example, vercel.json.
