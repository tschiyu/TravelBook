# TravelBook V1.2.2 — Test Report

## Verified locally
- 19 JavaScript regression suites passed (live cloud suite excluded).
- 26 Python unittest tests passed (real isolated Git sync/commit/push, CP950 simulation, migration scripts).
- Inline Chromium: 320, 390, 1280 px passed; basic editor creation, retained closed-field values, native validation opens invalid section, persistent save footer, default 8-person expense split and collapsed settings verified.
- Existing mobile/desktop navigation, private photo upload, external DM search, member deletion, map routing with mocked response and booklet retained.
- All six historical migration files byte-for-byte unchanged; no new SQL or paid service.

## Limitations
- Browser tests used inline Chromium and simulated storage/network, not real native mobile PWA, live Supabase or deployed GitHub Pages.
- Production GitHub Actions and real-device acceptance are pending.
- No provider credentials, private trips or cloud configuration included in ZIP.
