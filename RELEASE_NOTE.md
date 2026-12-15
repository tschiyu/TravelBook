# TravelBook V1.5.5 — Appearance, Daily Flow & User Guide

- Added Light, Dark and System appearance preferences saved per device.
- Added image selection, crop and preview to new-trip creation.
- Added dedicated Open-Meteo city geocoding and country-based city shortcuts (including Jeju, Seoul and Busan).
- Connected consecutive located itinerary stops on the live map: solid verified road geometry, dashed order-only links when routing is unavailable. No offline distance approximation.
- Added a compact daily itinerary flow view with stop times, durations and available transportation details.
- Added a top-right help link and bundled six-page Traditional Chinese PDF user guide.
- Preserved free services, Git safe synchronization, existing data schema and six SQL migrations. No new SQL, secrets or paid API.

Validation: 23 JavaScript suites, 26 Python tests and targeted Chromium UI tests at 320/390/430/768/1280 px. External services mocked; production cloud, live map/forecast and iPhone acceptance pending.
