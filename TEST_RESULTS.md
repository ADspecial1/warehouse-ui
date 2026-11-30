# End-to-end test results

- **Command:** `npm test` (`playwright test`)
- **Date:** 2026-12-01
- **Environment:** Node 24.22.3 (Node 24 LTS); Chromium, 1 worker, retries 0. API on
  `http://127.0.0.1:8000` (SQLite), UI dev server on `http://127.0.0.1:5173`. Credentials
  supplied via the `EVAL_*` environment variables; database seeded with
  `python manage.py seed_demo`.

## Summary

| Result | Count |
|---|---|
| Passed | 11 |
| Failed | 0 |
| Skipped | 0 |
| **Total** | **11** |

Duration: ~24s.

## Specs

| File | Tests | Result |
|---|---|---|
| `01-auth.spec.ts` | wrong password error; per-role nav visibility (technician / auditor / admin) | 4 ✓ |
| `02-technician.spec.ts` | load a free cell → occupied with pallet number; details panel; unload → free | 1 ✓ |
| `03-failures.spec.ts` | duplicate pallet number rejected; load into a just-occupied location rejected | 2 ✓ |
| `04-auditor.spec.ts` | no load/unload controls; direct API load is 403; dashboard count matches `/api/locations/` | 1 ✓ |
| `05-admin.spec.ts` | create technician → they log in → deactivate → login then fails | 1 ✓ |
| `06-multi-session.spec.ts` | a load in one session appears in another within 5s | 1 ✓ |
| `07-mobile.spec.ts` | 390×844: all 25 cells render, no horizontal scroll | 1 ✓ |

## Notes

- Specs share one database (`workers: 1`) and clean up after themselves: pallet
  numbers/barcodes use a per-run unique suffix, and `afterEach` unloads any
  locations a test touched, so the suite is repeatable on the same database.
- No `webServer` block in `playwright.config.ts`: the evaluator starts both servers.
  To reproduce locally, start the API and UI, export the `EVAL_*` vars, then `npm test`.
