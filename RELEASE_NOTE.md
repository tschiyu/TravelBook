# TravelBook V0.10.0 — Refined Edition

## Changes
- Consolidated cloud documentation into CLOUD.md and removed 12 obsolete/duplicate files. Guided updater now offers targeted Git cleanup, preserving custom files, cloud configuration, history and all four canonical migrations.
- Replaced the app icon with a travel notebook, route and location-pin design; added iOS touch and Android maskable icons.
- Simplified home shortcuts, grouped More menu, compacted cloud status, and made secondary itinerary controls and expense filters collapsible.
- Added distinct symbols for all 12 supported currencies in amounts and currency selection. TWD settlement and underlying accounting are unchanged.
- Updated user-facing README, deployment notes and regression tests.

## Compatibility
- APP 0.10.0 / DB API 1 / Schema 2 / Sync 1 / Media 1.
- No new database migration from V0.9; existing migration checksums unchanged.
- Existing cloud config and trip data retained. Earlier versions may still require pending migrations.
- Live browser, mobile and production deployment acceptance pending.
