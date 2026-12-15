# TravelBook V1.5.3 Test Report

Baseline: V1.5.2. Tested in the local Linux build environment, not the production deployment.

| Test | Result |
|---|---|
| 21 JavaScript regression suites (excludes live Supabase test) | PASS |
| 26 Python migration/updater tests | PASS |
| Actual inline Chromium, 320 / 390 / 1280 px | PASS |
| 13 other editor types, footer bounds, field horizontal bounds | PASS |
| 12 main pages, document horizontal bounds | PASS |
| FX automatic latest/historical, future date label, TWD=1, request cache, manual override, failure fallback (mock service) | PASS |
| Same-day expense/event options and clearing on date change | PASS |
| Weight and amount sliders, exact-sum validation, integer total conservation | PASS |
| Create expense + PNG receipt in one save, saved rate remains on re-edit (simulated local storage, actual Canvas encoding) | PASS |
| Six canonical SQL migrations byte-identical to V1.5.2 | PASS |
| Real Frankfurter endpoint | NOT RUN: DNS resolution unavailable in test environment |
| Real iOS Safari/PWA, Android and live Supabase Storage | Pending production acceptance |

Reproduce: `python tests/expense_browser.py` (requires Playwright, Chromium, Pillow); `python -m unittest discover -s tests -p 'test_*.py'`; run each `tests/*.test.js` except `cloud_live.test.js`, which needs a disposable live project. Screenshots contain synthetic rates and example receipts, not real exchange quotes. Cloud upload uses the existing private Storage policy; no new schema or paid service. The UI changes were tested in Chromium, not WebKit. The saved monetary rate remains the authoritative rate for accounting. An uploaded cloud file may remain unlinked if the subsequent trip commit fails; the app reports this and does not automatically delete the object.
