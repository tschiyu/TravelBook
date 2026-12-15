# TravelBook V1.1.2 Test Report

- PASS: 18 JavaScript regression suites, including location DM, audience filter, valid links, existing financial data and compatibility.
- PASS: 8 Python unit tests (migration script and updater release paths).
- PASS: Chromium inline browser tests at 390, 320, 1280 px, including DM creation from an itinerary, age filters, mocked Google Places photo navigation/attribution and no Google photo persistence.
- PASS: original four migrations byte-identical.
- PASS: prior cover, receipt, daily RoadMap, member removal, booklet, mocked routing tests.

Limitations: Chromium uses synthetic localStorage and mocked Google and road APIs. Real Google billing/API key restrictions, photo matching, production Supabase/Storage, GitHub deployment, and native mobile PWA remain unverified. No production repository or database was changed. This release has no new SQL. Store catalog URL must be entered manually; products are user-entered. Google photo preference lasts in the current page session only, private primary image choice persists. The user’s third numbered item was blank; no invented feature added.
