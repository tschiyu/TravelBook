# V1.4.1 Test Report

- JavaScript: 20 suites PASS (19 existing + quickplanner).
- Python: 26 tests PASS, including isolated actual Git repositories and migration checks.
- Chromium embedded UI: before final minor CSS/markup polish, 320 / 390 / 1280 px PASS, including floating entry, regional candidate lookup (mocked), map zoom, confirmed insertion, deletion, and mocked OSRM batch. Existing trip, expense, photo and booklet checks passed. Final minor UI polish rerun timed out; no final browser pass claimed for that polish.
- Core tests confirm adjacent-leg manual data invalidation on deletion, expense total NT$107,095 preserved, coordinate candidate validation and road eligibility.
- Six canonical SQL migrations are byte-for-byte unchanged. No new DB migration.
- Real public Wikipedia / OSM / OSRM, live Supabase, GitHub Actions, native mobile PWA and actual device touch behavior remain pending. No production data or repository was changed.
- Route distance/time are estimates; the real-road batch is explicitly initiated, sequential, capped at eight eligible legs, and stops on request failure. No alternative road selection or real-time transit/traffic service is claimed.
