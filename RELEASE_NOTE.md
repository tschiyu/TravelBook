# TravelBook V1.0.1 — Daily RoadMap & Travel Booklet

## Improvements
- Added daily RoadMap with ordered stops, per-leg distance and travel-time estimates, manual overrides, transport modes, and map links.
- Added explicit traveler deletion with pending equal-share recalculation or exact financial reassignment, dependency cleanup, and last-active-member protection.
- Blocked automatic conflict merging when a traveler is deleted.
- Redesigned offline HTML booklet with cover, linked table of contents, categorized transport/accommodation, daily itineraries, and A4 print layout.
- Updated end-user README and regression tests.

## Compatibility
- APP 1.0.1 / DB API 1 / Schema 2 / Sync 1 / Media 1.
- No new migration from V0.9 or later; existing four migrations remain unchanged.
- No cloud configuration changes. Update all collaborating clients.

## Limitations
- Route estimates use coordinates and planning assumptions, not actual road routing or live traffic. Unknown segments stay unknown.
- Financial reassignment preserves exact amounts but changes the responsible member. Inter-member repayments between the selected pair block reassignment.
- HTML booklet excludes private attachment originals and financial data; PDF is produced using browser printing.
- Production Supabase, GitHub Actions and native mobile PWA acceptance remain pending.
