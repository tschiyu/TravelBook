# TravelBook V1.5.6 — Smart Route & Weather Cover

- Automatic road routing after one-time opt-in per trip/device: adjacent located stops, default driving, walking supported. Reuses matching results and preserves manual overrides; refreshes changed legs while the active day is open. No offline approximations or paid routing APIs.
- Redesigned daily flow with a visual timeline, stop categories, start/end labels, distances, travel times and known stay totals.
- Added current weather icon, Celsius temperature, city and local data timestamp to the trip cover using Open-Meteo. Current conditions are not a future travel forecast.
- Redesigned eight-page Traditional Chinese illustrated user guide, accessible from the existing ? icon.
- Simplified update.bat to GitHub working directory + one Y confirmation; automatically syncs, validates, copies, removes only known obsolete tracked files, commits, pushes and verifies. Sync-only remains available via --sync-only. All safety checks and UTF-8 support retained.
- No new SQL migrations, secrets, API keys or paid services. Existing data schema and cloud configuration preserved.

Validation: automated JavaScript/Python regression and targeted Chromium tests. External services mocked; live GitHub/Supabase, Windows BAT and iOS/Android acceptance pending.
