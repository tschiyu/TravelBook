# TravelBook V0.9.0 RC — Test report

## Executed in the development environment

| Test | Result |
|---|---|
| Node.js syntax check (app and tests) | PASS |
| Core, finance, planner, render, cloud, tools, multitrip, assistant, sync and media suites | PASS — 10/10 suites |
| Original Jeju ticket total NT$107,095 and historical finance validation | PASS |
| Media target validation, file path traversal rejection, MIME/data URL restrictions, count and size limits | PASS |
| Cover uniqueness, 2.4:1 crop rectangle calculation and preview controls (DOM double) | PASS |
| Legacy data upgrade, copied trip excludes uploaded photos, event/expense deletion unlinks photos | PASS |
| Concurrent distinct media edits merge; competing covers fail validation | PASS |
| Local image card render and private image placeholders, Viewer hides upload/remove (DOM double) | PASS |
| Migration script/ledger tests | PASS — 6/6 |
| V0.5/V0.6/V0.8 migration SHA-256 vs previous release | PASS — all three identical |
| GitHub Actions YAML parse | PASS |
| Updater Pull/Copy/Commit/Push to isolated Git remote, original cloud-config.js SHA-256 unchanged | PASS |
| ZIP CRC and release allowlist | PASS |

Tests use synthetic data and mock Supabase responses; DOM doubles are not a real browser. Run `node tests/media.test.js` for new test, `for t in core finance planner render cloud tools multitrip assistant sync media; do node tests/$t.test.js || exit 1; done` for all, and `python -m unittest discover -s tests -p 'test_*.py'` for migrations.

## Not yet verified in production

- Chromium actual navigation to localhost was attempted; blocked by `ERR_BLOCKED_BY_ADMINISTRATOR`. The optional `tests/media_browser.py` (Playwright + Pillow) tests cover selection, crop preview, shopping and receipt photos, persistence, preview, reset and mobile overflow. It could not reach the application; no actual mobile/UI screenshot or passing browser claim.
- PostgreSQL/Supabase execution, server-side permission checks, private image fetch, cross-device photo rendering and actual production deployment have not been executed. No PostgreSQL engine was available in this environment; migration tests verify script structure/ledger and not actual SQL execution.
- Windows batch wrapper, iOS/Android photo picker and installed PWA offline/upgrade need device testing. Updater Python logic was run against a disposable local Git remote.
- Cloud file originals are excluded from JSON and offline HTML. Removing the association leaves originals in the private bucket, so they may be available to historical versions. Local images use lossy JPEG; HEIC and local PDF unsupported. File MIME checking and field validation are not a full malware scan.

See CLOUD_V0.9.md for the actual multi-account acceptance checklist. Do not treat RC as formally accepted until a test trip passes it.
