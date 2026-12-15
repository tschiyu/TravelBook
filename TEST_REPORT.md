# TravelBook V0.4.0 — Test Report

## Executed (PASS)
- `node --check` on all application/test JS.
- `node tests/core.test.js`: legacy seed, flight cost NT$107,095, data validation, CSV safety, navigation links.
- `node tests/finance.test.js`: V0.3 weighted/exact allocation, 500 conservation checks, repayment and receipt URL.
- `node tests/planner.test.js`: legacy compatibility, favorite validation, invalid/duplicate votes, unsafe photo URL, same-day reorder, route totals and overlap hint.
- `node tests/render.test.js`: static DOM-double page/editor rendering, favorites page, escaping and persistence.
- `node tests/cloud.test.js`: mocked login, permission/revision checks, duplicate-title identification, viewer delete guard, canceled deletion, active trip deletion of selected UUID and local isolation.

## Pending / limitations
- Real Chromium smoke attempt blocked at local URL: `net::ERR_BLOCKED_BY_ADMINISTRATOR`. No actual browser/iOS/PWA interaction marked PASS.
- No access to the user's Supabase: SQL migration and real server authorization, concurrent deletion, cascading FKs, invite invalidation and multi-device sync must be verified. `tests/cloud_live.test.js` contains disposable-trip tests for these deletion and role checks; run only in a test project. It does not directly query cascading rows; verify them via SQL Editor in the test project.
- No actual NAVER route API or coordinate/geolocation verification. Route totals are manual estimates; map is a relative-coordinate schematic. Voting is an editable traveler-preference record. Photo links are user supplied.
- Test on two same-name cloud trips: compare IDs, backup, cancel deletion, wrong confirmation, stale revision, Editor/Viewer denial, successful owner deletion only for selected ID, remaining trip still opens, former member cannot open deleted trip. Verify member/invitation rows gone and local data unchanged. JSON backup excludes account memberships/invites.
- Update all clients together; previous clients are refused by V0.4 RPC. No actual data or user configuration was accessed or modified.
