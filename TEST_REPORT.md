# V1.5.1 Test Report

Base: V1.5.0. Existing JSON fields (including coordinates used for real maps, road fingerprints, and weather) and all six canonical migrations are preserved. No data migration. Legacy `seed()` is retained as a regression fixture; the new default is `demoSeed()`.

- 20 JavaScript suites (excluding live cloud test): PASS, including demo, backward-compatible stored trips, removal of offline coordinate estimates, removal of graphical maps from booklet, existing accounting, synchronization, media, routing and permissions simulations.
- Python unit/integration: 26 tests PASS, with local mock Git remote, not Windows or live GitHub.
- Focused inline Chromium `tests/demo_browser.py`: PASS at 390, 320 and 1280 px, default demo, absence of RoadMap/coordinate views, actual map consent and pins, map zoom, simulated offline and tile failure, mocked OSRM results. The browser test embeds actual source with synthetic in-memory storage and mocked tiles/OSRM. The broader `release_browser.py` was adjusted but not fully rerun in this release.
- Real Supabase, live external maps/routes, GitHub Actions and iOS/Android PWA: pending. No actual cloud data was modified.
- Demo: published itinerary is a source for attractions and geographic grouping; all dates, times, financial values, purchase items and bookings are fictional. Coordinates are landmark points where sourced, not verified entrances or road navigation points. Unknown location and actual road data remain blank. No third-party photographs are copied.

Source: https://mkadventures.tw/article/325545 (five-day itinerary, 2026-05-19). Landmark points: https://mapcarta.com/N538148519 ; https://en.wikipedia.org/wiki/Iho_Tewoo_Beach ; https://mapcarta.com/W370361739 ; https://en.wikipedia.org/wiki/Sanbangsan ; https://en.wikipedia.org/wiki/Songaksan_(Jeju) ; https://en.wikipedia.org/wiki/Jeongbang_Waterfall ; https://en.wikipedia.org/wiki/Oedolgae ; https://en.wikipedia.org/wiki/Seongsan_Ilchulbong ; https://en.wikipedia.org/wiki/Udo_(Jeju_Province) ; https://mapcarta.com/W335845433 ; https://en.wikipedia.org/wiki/Kimnyoung_Maze_Park ; https://mapcarta.com/W372147153 .
