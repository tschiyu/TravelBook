# V1.5.5 Test Report

## Results
- PASS: 23 JavaScript regression suites (excluding credential-dependent cloud_live.test.js).
- PASS: 26 Python migration/updater tests.
- PASS: Chromium appearance/weather/cover browser test at 320, 390, 430, 768 and 1280 px (16 page widths in dark mode, theme switching, mocked geocoding and forecast, new local trip cover creation).
- PASS: Chromium daily-flow browser test at the same five widths: help link, responsive header, daily flow/detail navigation, MapLibre mock layer and GeoJSON checks.
- PASS: route geometry/order-only styling, missing/cancelled stop handling, stale route invalidation, HTML escaping, PDF reference and file signature.
- PASS: six-page PDF rendered with Poppler and inspected.
- PASS: migration byte-for-byte comparison to V1.5.4.

## Limitations
- Browser storage, Photon/MapLibre/Open-Meteo external services were mocked; no live WebGL tiles, road service or weather API acceptance.
- The PDF link target and bundled file were verified; native Safari PDF viewer, live GitHub Pages deployment and actual service-worker PDF viewing remain pending.
- Real Supabase cloud creation with a new cover (inline compressed image in existing trip JSON), existing cloud data and iPhone/Android device tests remain pending.
- The pre-existing full expense and editor browser suites were not rerun in their entirety for this release. Earlier screenshots used in the PDF are labeled as reference/demo views.
