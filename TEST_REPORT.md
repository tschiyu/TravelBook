# V1.5.6 Test Report

## Results
- PASS: 23 JavaScript regression suites (excluding credential-dependent cloud_live.test.js).
- PASS: 27 Python migration/updater tests. Real Git operations used isolated repositories with a local bare remote, including single-confirmation release, cancellation, stale ZIP, fast-forward, dirty/ahead/diverged working tree, pre-copy and pre-commit races, non-force push rejection, CP950 and ignored-file collision tests.
- PASS: Chromium smart_route_browser.py at 320, 390, 430, 768, 1280 px: selected city current weather, route opt-in and automatic recalculation after a location change, timeline totals, MapLibre road layer API double, disabling automatic queries and dark-mode width checks.
- PASS: additional 390 px browser checks: no automatic requests after disable, HTTP 429 routing failure cool-down, stale geometry ignored, city switch with weather HTTP 503 removes old weather.
- PASS: eight-page A4 Traditional Chinese PDF rendered with Poppler and visually checked; 16 screenshot placements, including new V1.5.6 UI and earlier reference screenshots for unchanged features.
- PASS: six historical SQL migrations byte-identical to V1.5.5.

## Limitations
- Browser storage and external Open-Meteo, OSRM and MapLibre APIs mocked. No live routing, actual tiles, production Supabase, native mobile PWA or Windows BAT execution tested. Existing full browser suites for other pages were not rerun in their entirety.
- Automatic road lookup requires one initial consent per trip/device; only active day, authorized editors, foreground, online. Max 8 per batch, 1.25-second minimum interval, 24 automatic calls per day per page session, 5-minute failure cooldown. Manual retry possible; no traffic data or geometric distance approximation.
- Cover shows current model conditions at selected city with local data time, not the trip-date forecast. UI screenshot weather and route numbers are simulated.
- Update tool stops on error and preserves partial working-tree changes or commits; does not roll them back. Git credential prompts and GitHub Actions deployment are separate from the single application confirmation.
