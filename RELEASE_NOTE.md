# TravelBook V1.5.3 — Expense Experience

## Improvements
- Fixed mobile editor overflow, native date input overlap and clipped save/cancel actions.
- Added keyless Frankfurter v2 daily reference rates, historical date lookup, latest-rate reference for future dates, manual override and rate-date display. Existing saved rates remain unchanged.
- Filtered related itinerary choices by expense date.
- Added allocation sliders with live TWD share preview and exact-amount validation.
- Added direct receipt/photo selection during expense creation and editing, using existing private media storage.

## Compatibility
APP 1.5.3 / DB API 1 / Schema 2 / Sync 1 / Media 1. No new migration, secret or paid API.

## Known limitations
Reference rates are not card settlement rates. Public API availability, iOS Safari and live Supabase Storage remain pending production verification.
