# TravelBook V0.3.0 — Test Report

## Executed in build environment
- `node tests/core.test.js`: PASS — original seed, flight totals, KRW, equal allocation, settlement, map links, data validation, CSV and persistence.
- `node tests/finance.test.js`: PASS — schema-1 compatibility, weighted/exact allocations, rounding conservation (500 cases), KRW, family groups, partial repayment, invalid entries, HTTPS receipt URL, settlement CSV.
- `node tests/render.test.js`: PASS — static rendering with a minimal DOM double; not a real browser.
- `node tests/cloud.test.js`: PASS — mocked Auth/RPC, client capability handshake, revision conflict, viewer/role denial, local data isolation. Does not prove SQL permissions.
- `node --check` all JS and test JS: PASS.
- ZIP integrity: verify using `unzip -t TravelBook_V0.3.zip`.

## Pending acceptance (not represented as passed)
- Actual Supabase SQL setup/migration, old-client denial, server rejection of invalid allocations, actual multi-account access and revision checks: run in a disposable test project before real data.
- Browser form interactions (weighted/exact mode, family quick-select, repayment), mobile layout, real PWA install and cache update, NAVER App and receipt access.
- Receipt photo upload and live FX not implemented. Shared receipt links rely on external file sharing permissions. Cloud document remains limited to 2 MB, full server-side schema validation is not implemented, only trusted family editors should have access.
- Existing V0.2 backups remain readable. V0.3 backups must not be used in V0.2, which cannot calculate the new financial fields correctly.

Browser smoke attempt: Chromium launched, but navigation to localhost was blocked by environment policy (`net::ERR_BLOCKED_BY_ADMINISTRATOR`). No real-browser acceptance result.
