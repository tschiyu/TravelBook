# TravelBook V1.2.2 — Simple Edition

- Simplified add/edit forms with common fields shown first and optional details collapsed.
- Kept Save and Cancel visible in the editor footer; only the form body scrolls.
- Added compact expense allocation summary without changing split calculations.
- Grouped trip settings, member management, backup/import and installation details.
- Automatically expands collapsed sections containing invalid native form fields.
- Preserved existing advanced values, private photos, routing, shopping DM, password recovery and cloud collaboration.
- No new paid API, database migration or cloud configuration required when upgrading from V1.2.1.

DB API 1 / Schema 2 / Sync 1 / Media 1. Existing six migrations remain unchanged. If upgrading from an earlier version, existing pending migrations still run through the gated deployment.

Verified: 19 JavaScript suites, 26 Python tests and inline Chromium at 320/390/1280 px. Real cloud and mobile PWA acceptance remain pending.
