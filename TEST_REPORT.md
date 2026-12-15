# TravelBook V0.10.0 — Test report

## Passed in the release environment

- Node.js syntax checks and 11 JS suites: core, finance, planner, render, cloud, tools, multitrip, assistant, sync, media, currency. Includes original NT$107,095 airfare, 500 finance rounding cases, 12 symbol mappings, original foreign-currency amounts, shopping subtotals, currency picker, grouped navigation, media and concurrent edit simulations.
- Python unittest: 8 cases (six migration/script checks plus two updater cleanup/release-list checks).
- Actual isolated Git test: extracted V0.9 into a clean main branch, created local bare remote, pushed V0.9, ran V0.10 updater, accepted cleanup, committed and pushed. Twelve known old files removed, new consolidated CLOUD.md and icons added; cloud-config.js, custom-notes.md, Git history and all four migration files preserved. Working tree clean after push.
- Four canonical SQL migration files byte-identical to V0.9. No new migration.
- Chromium 390×844 inline document test: actual HTML/CSS and scripts loaded with in-memory storage stubs, assets embedded, no page error, no horizontal overflow on home/itinerary/expenses/shopping/more, bottom navigation functional. Preview is a synthetic local-mode render, not production site. This is NOT a PWA/network/real-storage test.

## Pending

- Direct localhost browser navigation blocked by ERR_BLOCKED_BY_ADMINISTRATOR; no actual service worker, storage persistence or install testing in this environment.
- Actual GitHub remote could not be inspected or modified. User must run update.bat, answer y to cleanup, review other tracked files, and push. Actual GitHub Actions deployment not verified.
- Production Supabase authorization, cloud synchronization and storage not verified. iPhone/Android icon refresh, native image picker, touch behavior, and Windows batch execution need device acceptance.

## Checksums (unchanged)
f4b9ce201f97557ccca6dcb72677b3accaadb2ab10cb5601bb434e4cc72af7d2  supabase/migrations/20261215000100_api_v1.sql
a8d0c975e7b1c3dacf6df1141f46488278d5eadbe63c4a5454d60ba7ac3535e1  supabase/migrations/20261215000200_schema_v2.sql
5aabf1bf45bf96df1141d94c337e620d2c1d6ca37bb4efd7a0e49eb2bfb98e45  supabase/migrations/20261215000300_sync_v1.sql
a68e1abe3aa3385492a4c39bbfca32db34c58b338ec939070abf0a70a59439dd  supabase/migrations/20261215000400_media_v1.sql
