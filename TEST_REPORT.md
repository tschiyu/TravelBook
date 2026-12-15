# TravelBook V0.6.0 — Test report

## Automated execution
- JavaScript syntax checks: PASS.
- Seven Node test suites: core, finance, planner, render, cloud, tools, multitrip: PASS.
- Existing seed amount NT$107,095, KRW conversion, weighted/custom amount, 500 rounding cases, repayments: PASS.
- Actual V0.5 seed fixture conversion schema1 → schema2, UUID and unknown fields preserved, hotel/car and original flights: PASS.
- 90-day / 100-person boundary, leap day, invalid date range, inactive member historical balance, referenced-member deletion, empty new trip, independent duplicate, JPY, Google Maps URL, multiple accommodation: PASS.
- Existing cloud REST mock, revision conflict, viewer guard, same-title trip deletion, revoked-access cleanup: PASS (mock only).
- Dynamic six-day trip render and dynamic editors: PASS (DOM double, not real browser).
- Four Python migration generator/checksum tests and workflow YAML parse: PASS (not execution of SQL against PostgreSQL).
- Original migration byte identity: PASS; SHA-256 f4b9ce201f97557ccca6dcb72677b3accaadb2ab10cb5601bb434e4cc72af7d2 (V0.5 archive matches V0.6).
- Update tool: PASS in disposable Linux Git repository + local bare remote; pull, allowlist copy, staged diff, commit and push, clean working tree, preserved cloud-config.js and baseline migration. No production repository touched.

## Blockers / pending verification
- Chromium Playwright attempted real local HTTP test; blocked on first page.goto with `net::ERR_BLOCKED_BY_ADMINISTRATOR`. Cannot assert browser rendering, touch grip, PWA/Service Worker or iOS/Android operation passed. Browser smoke script included.
- No production database credentials or actual Supabase environment; SQL/RLS/Storage and schema2 migration not executed live. Test on dedicated project/temporary trips before using private files. Server validates selected fields, not all front-end constraints.
- GitHub workflow syntax checked and action versions checked against official release documentation, but live deployment not run. Confirm build/migrate/deploy in your repository.
- Windows update.bat requires actual Windows Python/Git verification. Local update tool simulated with a temporary Git repository on Linux; no production files modified.
- Current release keeps a single local trip slot, manual exchange rate, cover link, archive marker; account-to-traveler linking, per-member colors, attachments directly linked to itinerary/expense remain future work.
