# TravelBook V0.5.0 — Test Report

## Executed in build environment
- PASS: JavaScript syntax checks (app and tests).
- PASS: Node core.test.js — initial expenses NT$107,095, currency conversion, settlement, backup, CSV protection, ordering, NAVER links.
- PASS: finance.test.js — weighted/exact allocation, rounding conservation (500 cases), repayments, families, CSV.
- PASS: planner.test.js — optional place data, voting, route totals, overlap hints and financial regression.
- PASS: render.test.js — DOM-double rendering, including travel tools, editors, escaped data (not a real-browser test).
- PASS: cloud.test.js — mocked Auth/RPC, independent local/cloud, revision conflict, viewer restriction, revocation, same-name trip deletion.
- PASS: tools.test.js — all five days in offline HTML, HTML escaping, no expense ledger, weather parsing with synthetic data, old optional fields and unknown field preservation, API version constants.
- PASS: Python migration-script generation (3 tests): SQL baseline equivalence, transaction/ledger/checksum/lock generation, invalid nested transaction rejection and checksum changes. No real database execution.
- PASS: public configuration syntax check with synthetic key; workflow YAML parsed. Not proof of actual Actions permissions or hosted deployment.
- PASS: ZIP integrity and release file allowlist checked.

## Pending / blocked
- Chromium via Playwright attempted against local HTTP server; browser returned ERR_BLOCKED_BY_ADMINISTRATOR. No real desktop/mobile/PWA UI acceptance claimed.
- No access to user's Supabase or GitHub administrative environment; SQL execution, actual migration ledger replay, private Storage upload/download/delete, RLS and GitHub Actions deployment are not yet verified. The included `tests/cloud_live.test.js` is an optional test for a dedicated Supabase project with three confirmed test accounts and synthetic disposable trips/files. Do not run deletion tests on production trip data.
- Open-Meteo actual network and weather availability not tested here (parser tested with synthetic data). Weather is only retrieved on user request.
- Windows updater not tested on Windows. Python allowlist inspected; user confirms before stage/commit/push. Review file differences, especially custom workflow and config, before updating.
- Print-to-PDF and file downloads on actual iOS/Android not verified. Offline HTML is an explicit snapshot, not auto-sync and not an embedded PDF generator.
- Database SQL retains the fixed five dates and eight-person constraints. Storage policy correctness assumes no other policies grant broad bucket access. Backup and real authorization verification required before uploading sensitive content.

## Deployment acceptance
1. Back up all trip JSONs/config and stop concurrent writes; test first on a dedicated project if possible.
2. Confirm migration success and stable capabilities `db_api:1`, `data_schema:1` using verified login. Existing trips, members, revision and financial values preserved. Old clients rejected; reload all devices.
3. Check workflow twice: first baseline applied once, second skipped by ledger. Introduce a failing SQL only on a disposable test branch/project and verify no Pages deploy; do not test failures on production.
4. Test Admin, Editor, Viewer, unauthorized user on shared data and attachments. Test deletion guard on a disposable trip with a private file. Confirm no public URL access. Then delete test data via app/Storage API.
5. Verify five-day offline HTML, print to PDF, weather status and download on mobile; use airplane mode with exported HTML. Confirm cloud remains read-only when offline.
