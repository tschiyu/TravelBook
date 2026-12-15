# TravelBook V0.7.0 — Smart Travel Assistant

## Release Information
- APP Version: 0.7.0
- DB API Version: 1 (unchanged)
- Data Schema Version: 2 (unchanged)
- Database Migration Required: NO (from V0.6)
- Manual Supabase Operation: NO (existing gated deployment)
- Cloud Config Update Required: NO

## New Features
- Added per-traveler packing lists, quantities, estimated item weights, and packing progress.
- Added outbound/return checked and cabin baggage allowances, actual weights and overweight warnings.
- Added non-destructive bulk baggage setup and per-traveler common packing templates.
- Added place detail fields for hours, admission, parking, official links and family/rainy-day tips.
- Added private file-to-itinerary and file-to-expense associations, with explicit unlinking.
- Added daily, out-of-trip, undated, category, currency and payment-method expense analysis.
- Enhanced offline booklet with place detail text and quick-add packing entry.

## Compatibility
- Preserved V0.5/V0.6 SQL migration files byte-for-byte.
- Added optional JSON fields; existing DB API V1 and Data Schema 2 are retained.
- Existing cloud accounts, trip IDs, roles, expenses and attachments remain unchanged.
- Updated service-worker cache, release file manifest and GitHub Actions regression tests.

## Known Limitations
- No live AI recommendations, live POI information or airline rule lookup; user-entered details and baggage limits only.
- Attachments use the existing authenticated private storage; one association per file, no inline gallery or binary JSON backup.
- Packing is visible to all authorized trip members. New optional fields are validated on the client; trust-based family collaboration only.
- V0.6 can still connect, but upgrading all devices is recommended; older full imports/resets may remove new fields.
- Real Supabase, GitHub Actions, Windows and mobile browser validation remain pending.
