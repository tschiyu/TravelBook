# TravelBook V1.0.0 — Official Release

## Overview
- First V1.0 release of the family travel planner: itineraries, navigation, shared expenses, souvenirs, luggage, private photos and receipts, travel booklet, trip history and recovery.
- Retains the refined app icon, compact mobile UI, 12 currency symbols, and user-oriented README.

## Stability & Maintenance
- Added stale local-tab write protection and safe refresh after editing.
- Added authentication refresh race protection and AbortController timeout fallback.
- Added scope-specific PWA caches, fresh shell downloads, and an explicit static asset allowlist.
- Added unsaved-draft warnings before trip switching, logout, restoration, and update.
- Expanded automated regression and browser UI acceptance coverage.

## Compatibility
- APP 1.0.0 / DB API 1 / Schema 2 / Sync 1 / Media 1.
- No new database migration from V0.9 or V0.10; existing canonical migrations are unchanged.
- Existing cloud configuration, Git history, trips, permissions and images are retained by the update process.
- Upgrade with update.bat and verify gated deployment.

## Validation status
- Local automated and inline Chromium tests passed. Production GitHub Actions, real Supabase/RLS, PWA installation and iPhone/Android acceptance remain pending.
- Local mode supports one active trip; cloud writes require a connection; private cloud original files are not included in JSON backups. HEIC requires conversion.
