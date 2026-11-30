# Warehouse UI

React + TypeScript frontend for the Warehouse take-home assessment. It renders the
5×5 storage map with live polling, pallet load/unload for technicians and admins, a
shuttle status view, an analytics dashboard for auditors and admins, and user
administration for admins — all behind token auth with role-aware navigation and
route guards.

- **API repo:** [`../warehouse-api`](../warehouse-api) (Django REST Framework). See its
  README for endpoints, error codes and how to run the backend.
- **Hosted UI:** _TODO: Vercel URL_
- **Hosted API:** _TODO: Render URL_

### Documentation

- [DESIGN.md](./DESIGN.md) — architecture, data model, permissions matrix, workflows,
  validation/concurrency decisions, trade-offs, deferred work.
- [TEST_RESULTS.md](./TEST_RESULTS.md) — latest end-to-end run and counts.
- [AI_USAGE.md](./AI_USAGE.md) — how AI was used on this repo.

## Runtime

- **Node 20 LTS** (see `.nvmrc` and `engines`).
- Vite 5 + React 18 + TypeScript, MUI, React Router, TanStack Query, Recharts.
- Playwright for end-to-end tests.

## Quick start

```bash
nvm use                 # Node 20
npm install
cp .env.example .env     # set VITE_API_BASE_URL if the API isn't on 127.0.0.1:8000
npm start                # vite dev server on 127.0.0.1:5173
```

The API must be running (default `http://127.0.0.1:8000`). Start it from
`../warehouse-api` and make sure its `CORS_ALLOWED_ORIGINS` includes
`http://127.0.0.1:5173`.

## Scripts

| Script | Does |
|---|---|
| `npm start` / `npm run dev` | Vite dev server (`127.0.0.1:5173`, strictPort). |
| `npm run build` | Type-check (`tsc --noEmit`) then production build. |
| `npm run preview` | Serve the production build. |
| `npm test` | Playwright e2e suite (`tests/e2e`). |
| `npm run typecheck` | Type-check only. |

## Environment variables

| Variable | Purpose | Default |
|---|---|---|
| `VITE_API_BASE_URL` | API base URL (resolved in `vite.config.ts`, injected as `__API_BASE_URL__`). | `http://127.0.0.1:8000` |
| `API_BASE_URL` / `REACT_APP_API_BASE_URL` | Alternative sources, in that precedence after `VITE_API_BASE_URL`. | — |
| `HOST` / `PORT` | Dev/preview server host and port. | `127.0.0.1` / `5173` |

Any trailing slash on the API base URL is stripped. See `.env.example`.

For the e2e tests, credentials come **only** from the environment and are never
hardcoded: `EVAL_ADMIN_USERNAME` / `EVAL_ADMIN_PASSWORD`, and the `EVAL_AUDITOR_*`
and `EVAL_TECHNICIAN_*` pairs. The suite throws a clear error at start if any are
missing. Test base URLs: `UI_BASE_URL` / `BASE_URL` (UI) and the same API chain
above for direct API calls in helpers.

## Testing

```bash
# with the API + UI running and EVAL_* exported:
npm test
```

Playwright runs Chromium only, one worker, no retries, and has **no `webServer`**
block — the evaluator starts both servers. Specs use per-run unique pallet
numbers/barcodes and clean up in `afterEach`, so the suite is repeatable against the
same database. Latest run: **11 passed, 0 failed, 0 skipped** — see `TEST_RESULTS.md`.

## Deployment

- **Vercel** static build (`npm run build`, output `dist/`). `vercel.json` rewrites
  all routes to `/index.html` for client-side routing.
- Set `VITE_API_BASE_URL` to the hosted API URL in Vercel's environment.
- Free-tier API services cold-start after idle, so the first load after a quiet
  period may wait ~30–60s for the backend to wake.

## Demo accounts

Usernames come from the backend's `EVAL_*` environment variables (e.g. `admin`,
`auditor`, `technician`). **Passwords are never committed** — they live only in the
environment locally and in the host's dashboard for the deployed instance.

## Known limitations / deferred

- Token is stored in `localStorage` (readable by injected scripts); a production app
  would prefer an httpOnly cookie. See `DESIGN.md`.
- The map polls every 4s rather than using websockets; adequate for the 5-second
  freshness requirement.
- No optimistic UI: mutations wait for the server, then refetch (server is the single
  source of truth).
- The Recharts dashboard bundle is large; it could be route-split to shrink the
  initial download.
