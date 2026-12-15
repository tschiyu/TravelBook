# TravelBook V0.4.0 — Smart Itinerary & Trip Management

## New Features
- Added cloud trip identification, active-trip indicator, revision, dates and updated time.
- Added per-trip JSON backup and owner-only permanent trip deletion with typed confirmation and revision check.
- Added duplicate-title warning before creating cloud trips.
- Added place favorites, traveler preference voting, and copying between favorites and daily itineraries.
- Added HTTPS photo links, daily route overview, manual duration and drive-time totals, overlap hints, and coordinate schematic.
- Added same-day desktop drag-and-drop sorting, retaining mobile up/down controls.
- Preserved V0.3 finance, settlement, local storage and cloud collaboration.

## Deployment
- Existing V0.2/V0.3 Supabase: run `supabase/migrate_v0.3_to_v0.4.sql` once; then deploy all client files.
- New database: use `supabase/setup.sql` once. Local-only mode needs no SQL.
- Preserve existing `cloud-config.js` and private backups; all cloud clients must upgrade.

## Limitations
- Voting records traveler preferences and can be filled by editors; it is not account-authenticated voting.
- Route overview uses manually entered data; no live driving estimates, route tiles, photo uploads or automatic multi-stop navigation.
- Deletion is permanent; JSON backup does not include permissions or invitations.
- Live Supabase and mobile/browser validation remain pending unless separately verified.
