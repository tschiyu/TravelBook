# TravelBook V1.5.1 — Clean Maps & Real Itinerary Demo

- Removed the duplicate RoadMap panel, illustrated maps, and coordinate-only fallback views from itinerary, map studio and booklet.
- Removed straight-line distance/time estimates and straight-line route ordering suggestions. Keep manual values and validated online OSRM road results; unknown segments remain pending.
- Retained online OpenStreetMap tiles, numbered markers, map search and navigation, and existing route data for backward compatibility. Tile errors hide markers instead of showing a blank coordinate map.
- Added a five-day Jeju demo adapted from a published itinerary: 30 stops, accommodation, transport, example expense and shopping records. Sample schedules, costs and bookings are fictional.
- Existing local/cloud data is not overwritten. New empty local installations use the demo; manual reset remains explicitly confirmed.
- APP 1.5.1 / DB API 1 / Schema 2 / Sync 1 / Media 1. No new SQL, no paid API or cloud configuration change.

Validation: 20 JavaScript suites, 26 Python tests, focused Chromium tests at 320/390/1280 px. Production Supabase, live map/route APIs and native mobile PWA are not verified.
