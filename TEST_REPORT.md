# V1.5.7 Test Report

- PASS: 24 JavaScript regression suites (excluding credential-dependent cloud_live.test.js).
- PASS: 27 Python migration and updater tests, including isolated real Git repositories.
- PASS: demo_prep_browser.py at 320, 390, 430, 768 and 1280 px: visible up/down controls and click behavior, no page horizontal overflow, sample weight slider and conversion to fixed amounts with successful save, shared checkbox -> member -> partial family -> complete family.
- PASS: expense_browser.py at 320, 390 and 1280 px: editor bounds, expense date filter, automatic reference FX (mock), manual override, service failure, sliders, receipt and saved totals; 13 other editor types and 13 main tabs checked.
- PASS: demo_prep.test.js: 30 entries and sourced addresses, 25 coordinates, chronological time order, all expense totals, shared and individual check state, concurrent member edits, legacy fallback, copy/reset and reorder invalidation.
- PASS: six historical migrations unchanged from V1.5.6.

## Limitations
Browser storage and external API responses mocked. No production Supabase, actual routing, iPhone Safari or Windows BAT acceptance performed. Not all earlier browser suites were rerun. Some historical browser fixtures target older demo contents and may need adaptation. Five entries use address-only navigation; exact parking/entrance or live road duration not verified. Sample costs, times and bookings are illustrative. The V1.5.6 PDF is unchanged; README documents the new behaviors. Shared preparation uses the existing data schema, so all editors should upgrade to avoid inconsistent old-client interpretation. No SQL migrations or paid API additions.
