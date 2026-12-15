# TravelBook V1.2.1 — Test Report

## Verified locally
- JavaScript syntax check: all root JS passed.
- 19 JavaScript regression suites: PASS (core, finance, planner, render, cloud, tools, multitrip, assistant, sync, media, currency, release, roadbook, route_online, booklet, mapstudio, illustrated, location_dm, v121).
- Python unittest: 26 tests passed, including isolated real Git sync, cleanup, commit/push, Windows CP950 simulation and migration-script checks.
- Chromium inline tests: 320 / 390 / 1280 px passed; first itinerary card heights 333 / 292 / 230 px, photo region 124 px. No horizontal overflow on tested pages.
- Verified private photo upload, external image/product search and age filter; legacy Google key ignored; no billable integration controls or client research function.
- Verified existing roadmap, simulated road request, member deletion, ledger total NT$107,095, cover, shopping photo, receipt and five-day booklet DOM/print styles.
- Verified five historical SQL files byte-for-byte unchanged; new migration disables legacy research RPC and revokes execute permission. SQL script generation verified, not executed against PostgreSQL.
- Verified service-worker mock removes old scoped cache; paid configuration not in new cache or publication workflow.

## Not verified in production
- Live Supabase migration, authorization, real mail delivery, official GitHub Actions and native mobile/PWA installation.
- Browser tests use inline Chromium, simulated storage and network responses; no paid API calls.
- Existing provider keys/remote Edge Function are not deleted by this ZIP. Revoke dedicated keys and remove previously deployed function as described in DEPLOYMENT.md. Existing subscriptions or incurred charges are not changed by updating the app.
- Public map/routing/weather and free hosting quotas/availability remain provider-dependent. No guarantee of perpetual zero cost if administrators use paid plans or third-party services.
