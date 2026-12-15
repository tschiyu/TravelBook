# TravelBook V1.4.1 — Quick Itinerary & Route Planning

- Added a floating quick-add menu: map selection, regional search, and favorites.
- Added coordinate-backed Wikipedia search and nearby map discovery with explicit user confirmation.
- Added visible stop deletion with preservation of related expense/shopping records and recalculation of the affected next leg.
- Added automatic coordinate-based distance/time estimates and one-click batched OSRM road queries (up to 8 eligible legs).
- Added direct access to per-leg transportation settings and navigation.
- Retained free service architecture, GitHub safe synchronization, and all six historical migrations.

APP 1.4.1 / DB API 1 / Schema 2 / Sync 1 / Media 1. No new SQL migration or paid API required.

Limitations: Wikipedia has incomplete POI coverage; actual road requests require consent and use public service limits. Transit is approximate; live traffic and real alternative routes are not provided. Live external service and native mobile PWA acceptance remain pending.
