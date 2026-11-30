# AI usage — Warehouse UI

## Tools

- **Claude Code** — for the implementation and the tests: writing the React/TypeScript
  code, running the dev server and build, and running the Playwright end-to-end suite.
- **Claude chat** — for planning the spec, reviewing progress between phases, and
  working through the deployment steps (Vercel, and the Render/Neon backend it talks to).

## How I worked

I wrote a spec (`CLAUDE.md`) for this repo up front, then built it in the five phases
listed there, one at a time. After each phase I ran it in a real browser against the
API and checked the behaviour against the spec — login and role-based nav, load/unload
on the map, the dashboard, and the user admin flows — and only committed once a phase
actually worked. Each phase is its own commit. Phase 4 then turned those checks into the
committed Playwright suite (`tests/e2e`), which runs 11/11.

## What verification caught

- **Login returned 403 instead of 401.** The API gave the wrong status for bad
  credentials (a DRF default), which showed up when testing the login screen; it was
  fixed on the API side and re-checked here.
- **Stale server processes caused false 500s.** Early browser runs showed the login POST
  returning 500. It turned out old backend `runserver` processes were still bound to the
  port against a deleted database — the UI was fine. I started tearing down leftover
  servers properly between test runs.
- **Vercel rejected Node 20.** Node 20 is discontinued on Vercel, so the deploy failed.
  I switched this repo to Node 24 LTS (`engines`, `.nvmrc`, docs), did a clean
  `npm install` and `npm run build`, and re-ran the full Playwright suite on Node 24
  (11/11) before redeploying.
- **A whitespace issue created an extra user.** After the first backend deploy the hosted
  database had a 4th account, `" demo_admin"` with a leading space, from a stray space in
  an env value. It was deleted and the seed hardened so it can't happen again.
- **Neon CLI files were committed by mistake** (on the API repo) and then removed, followed
  by a scan of the git history for any connection string or password — which came back
  clean.

## Uncertainty

- **No Linux fresh-clone run.** Everything was developed and verified on Windows; a clean
  clone → install → build → e2e on Linux (Codespaces/CI) hasn't been done yet.
- **Free-tier cold starts.** The backend sleeps when idle on the free tier, so the first
  load after a quiet period can take roughly 50 seconds while it wakes.
