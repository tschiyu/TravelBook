# TravelBook V0.6.0 — UX Optimization & Multi-Trip Management

## Release Information
- APP Version: 0.6.0
- DB API Version: 1
- Data Schema Version: 2
- Database Migration Required: YES (new schema-v2 migration)
- Manual Supabase Operation: NO with existing gated deployment
- Cloud Config Update Required: NO
- Existing Data: Schema 1 read/upgrade supported; live validation pending

## New Features
- Added configurable trips (1–90 days, 1–100 travelers), country, cover link, navigation provider, destination coordinates and preferred currency.
- Added new/duplicate/archive trip workflows and quick access to the cloud trip list.
- Added dynamic adult/child members, family groups, deactivation and referenced-member deletion checks.
- Added dynamic itinerary dates, touch grip reorder, SVG navigation and compact mobile layout.
- Added multiple flight/transport, hotel and rental-car records.
- Added 12 currencies, Google Maps links, destination weather and dynamic offline booklet.
- Preserved previous expense, settlement, favorites, shopping, invitation, access and private storage features.

## Maintenance
- Added schema 2 migration; preserved API V1 and all previous migration bytes.
- Rejected legacy client RPC operations after schema upgrade.
- Removed Git pager in update tool; added .gitattributes and deployment link.
- Updated official GitHub Actions versions for Node 24-compatible workflows.

## Known Limitations
- Cloud multi-trip; local mode maintains one active trip with explicit backup/replace.
- Cover is a clickable HTTPS link, not a custom embedded image. Copy excludes reservations, expenses, shopping, repayments and attachments. Archive is a marker, not read-only.
- No live currency rates, automatic route ETA, member/account binding or direct attachment-to-event links.
- Real Supabase, Actions deployment, Windows and iPhone/Android validation remain pending. Chromium localhost blocked by environment policy. Server validation is not exhaustive.
