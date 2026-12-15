# TravelBook V1.4.0 — Travel Mode

## Release changes
- Added a travel-day mode with date selection, next-stop display, navigation, shopping DM and quick expense entry.
- Added temporary personal completion checkmarks; shared itinerary state is unchanged.
- Integrated travel library, interactive map, place details and shopping cards in one release.

## Cumulative features
- 旅程列表與範本
- 互動地圖與景點資料
- 景點詳情與購物 DM
- 旅遊規劃與旅途中模式

## Compatibility
- APP 1.4.0 / DB API 1 / Schema 2 / Sync 1 / Media 1.
- No new SQL migration or cloud configuration; all six historical migrations remain unchanged.
- No new paid API or subscription; public services remain subject to availability and usage policies.
- Preserved safe GitHub synchronization and UTF-8 updater.

## Validation
- 19 JavaScript regression suites; 26 Python tests; inline Chromium at 320 / 390 / 1280 px.
- Live Supabase, GitHub Actions, external providers and native mobile PWA acceptance remain pending.
