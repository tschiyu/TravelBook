# TravelBook V1.5.7 — Complete Demo & Shared Preparation

- Rebuilt the five-day Jeju local demo with 30 scheduled events, sourced addresses and 25 verified coordinate-bearing event entries. Remaining stops use address navigation only.
- Updated demo expenses with valid dates, weighted, fixed-amount and equal splits; refreshed accommodation, flights, shopping, packing and preparation samples.
- Exposed up/down reorder controls directly on itinerary cards; improved action wrapping and narrow-screen scrolling. Changed inbound route data is invalidated after reordering.
- Added bidirectional shared preparation: family toggles update active members; member toggles update aggregate progress, with partial completion and all-member completion states. Preserves legacy checks and merges independent member changes.
- Existing local/cloud trips are not replaced on upgrade. The explicit local demo reset replaces local data only; backup first.
- Existing one-confirmation GitHub updater, free APIs and six historical SQL migrations retained. All editors should update to this version. Existing V1.5.6 illustrated PDF retained.

Validation: 24 JS regression suites, 27 Python tests, 5 targeted Chromium widths and 3 expense regression widths. Production cloud, live routing and native phone verification remain pending.
