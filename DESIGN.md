# Design notes — Warehouse UI

This document explains how the frontend is built and the decisions behind it. The
backend has its own README; this focuses on the UI and the system behaviour it
relies on.

## Interpretation of the brief

A small warehouse has a 5×5 grid of storage cells. **A1 is a transfer point** — it
cannot hold stock. Technicians load and unload pallets; auditors get a read-only
analytics view; admins manage users. Operations are instantaneous (the shuttle is a
status display, not a workflow actor). The server is the single source of truth; the
UI mirrors its rules for fast feedback but never substitutes for them.

## Architecture

- **Vite + React 18 + TypeScript.** Strict TypeScript; the production build
  type-checks before bundling.
- **Routing:** React Router. A single `<RequireAuth>` wrapper protects the app shell;
  nested `<RequireRole>` wrappers protect `/dashboard` (auditor, admin) and `/users`
  (admin). Unknown routes redirect to the map.
- **Server state:** TanStack Query owns all remote data. The map polls every 4s
  (`refetchInterval: 4000`), meeting the 5-second freshness requirement; the shuttle
  polls every 4s and the dashboard every 8s. Mutations invalidate the relevant query
  so the UI reflects the server immediately after a load/unload/user change.
- **Local/UI state:** React `useState` for dialogs, form fields and snackbars. No
  global store is needed — auth is the only cross-cutting state, held in a small
  `AuthContext`.
- **API layer:** one typed `fetch` wrapper (`src/api/client.ts`). It attaches the
  `Authorization: Token` header, parses the `{detail, code, errors}` error envelope
  into a typed `ApiError`, and on a 401 for an authenticated request clears the token
  and redirects to `/login`.
- **Design system:** MUI for components and theming, Recharts for the history chart.

### Folder layout

```
src/
  api/client.ts        fetch wrapper, ApiError, typed endpoint methods
  auth/                AuthContext (session) + route guards
  components/          WarehouseMap, LoadDialog, PalletDetailsDialog, Layout
  hooks/useWarehouse   locations query + free-location helper
  pages/               Login, Map, Shuttle, Dashboard, Users, Forbidden
  navigation.tsx       role-filtered nav model
  types.ts             shared domain types
tests/e2e/             Playwright specs + helpers
```

## Data model (as consumed by the UI)

- **Location** — `code` (e.g. `B2`), `column`, `row`, `is_transfer_point`,
  `is_occupied`, and the nested in-stock `pallet` (or `null`).
- **Pallet** — `pallet_number`, `barcode`, `item_name`, `quantity`, `status`
  (`IN_STOCK` / `UNLOADED`), `location_code`, `loaded_at` / `loaded_by`,
  `unloaded_at` / `unloaded_by`.
- **Shuttle** — `identifier`, `status`, `battery_percent`, `updated_at`.
- **Dashboard** — stat totals plus `history`, `oldest_pallets`, `occupancy_by_row`
  and `recent_events`.

Capacity is 24 (25 cells minus the A1 transfer point).

## Permissions matrix

| Capability | Technician | Auditor | Admin |
|---|:--:|:--:|:--:|
| View map, shuttle, pallets | ✓ | ✓ | ✓ |
| Load / unload pallets | ✓ | — | ✓ |
| View dashboard & events | — | ✓ | ✓ |
| Manage users | — | — | ✓ |

The nav only renders links a role can use, and the route guards block direct URL
access (redirecting to `/403`). These are **UX conveniences** — every endpoint is
also enforced server-side, which the e2e auditor spec verifies by calling the load
API directly and asserting a 403.

## Key workflows

- **Load.** Clicking a free cell (technician/admin) opens the Load dialog with that
  destination preselected; a global "Load pallet" button opens it with no preselect.
  The dialog validates client-side (mirroring the API regex/length/range rules), then
  submits. Field errors from the API render inline. A 409 (location taken, duplicate
  pallet number/barcode) shows the server message, refetches the map, and keeps the
  dialog open so the user can adjust. Success closes the dialog, shows a snackbar
  naming the pallet and location, and the cell flips to occupied after refetch. The
  submit button is disabled while pending to prevent double submits.
- **Unload.** Clicking an occupied cell opens a details panel (pallet number, barcode,
  item, quantity, loaded at/by). Technicians/admins get an Unload button with a
  confirmation step; on success the cell returns to free.
- **User admin.** Admins create auditor/technician users, change a non-admin's role,
  reset passwords, and deactivate/reactivate (with confirmation). Admin rows are
  read-only, reflecting the backend rule that admins cannot modify themselves or other
  admins. Deactivating revokes the user's tokens server-side, so their session dies.

## Validation and concurrency decisions

- **Client validation mirrors, never replaces, the server.** The Load dialog enforces
  `pallet_number` `^[A-Za-z0-9-]{1,32}$`, `barcode` `^[A-Za-z0-9-]{4,64}$`, item name
  1–120 chars and quantity 1–100000 for instant feedback, but the server re-validates
  and owns the outcome.
- **Conflicts are expected, not exceptional.** Because several technicians can act at
  once, the UI treats 409s as a normal path: show the real server message, refresh the
  map, keep the form open. The backend serialises competing loads with a locked
  transaction and partial unique constraints; the UI simply surfaces whatever it
  returns.
- **No optimistic updates.** Given the correctness-sensitive domain (you must not
  show a cell as free when it isn't), mutations wait for the server and then refetch,
  rather than guessing and rolling back.

## History chart meaning

The dashboard's 7-day stacked bar shows, per day, pallets **occupied** vs **free**
(occupied + free = capacity). Each of the six past days is the count in stock at
23:59 Asia/Kolkata; today's bar is the current live count. The backend derives this
purely from pallet `loaded_at` / `unloaded_at` timestamps — it is never stored
separately — so the history can't drift from the live map, and today's value always
equals current occupancy. The caption on the chart states this.

## Trade-offs

- **Token in `localStorage`.** Chosen for simplicity and reload-persistence; the
  cost is XSS exposure (any injected script can read it). A production system would
  use an httpOnly, SameSite cookie. Documented here deliberately.
- **Polling over websockets.** A 4s poll is simpler to build and host than a realtime
  channel and comfortably meets the 5-second requirement; the multi-session e2e test
  confirms cross-session propagation within 5s.
- **MUI + Recharts.** Fast to build a consistent, accessible UI; the cost is bundle
  size (notably Recharts), which could be route-split later.
- **Details as a modal dialog** rather than a side panel — simplest responsive
  behaviour and easiest to test; the data shown is identical.

## Deferred / future work

- Route-split the dashboard to shrink the initial bundle.
- Realtime updates via websockets instead of polling.
- Optimistic UI with rollback for snappier loads, once conflict UX is proven.
- Richer pallet search/filter UI on top of the existing `/api/pallets/` endpoint.
- Move the token to an httpOnly cookie (requires an auth-flow change on the API).

## AI usage

`AI_USAGE.md` is written by the human from what actually happened during development;
it is intentionally not auto-generated.
