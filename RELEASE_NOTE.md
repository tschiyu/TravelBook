# TravelBook V0.8.0 — Advanced Cloud Synchronization

## Release Information
- APP Version: 0.8.0
- DB API Version: 1 / Data Schema: 2 / Sync Protocol: 1
- Database Migration Required: YES (new sync migration)
- Manual Supabase Operation: NO with existing gated deployment
- Cloud Config Update Required: NO

## New Features
- Conservative three-way merge for compatible concurrent edits, with one revision-checked retry.
- Conflict protection and unsaved draft export for incompatible changes.
- Administrator-only history of up to 20 replaced trip snapshots, actor/time, JSON download, and version restoration.
- Recoverable trip trash, restoration with existing membership, and explicit permanent deletion with attachment checks.
- Server-side authorization for history, trash and private attachment access.
- User-focused GitHub README with quick start, shared trip, practical feature guidance and mobile installation.
- Separate deployment and maintenance instructions.

## Compatibility and Maintenance
- Preserved DB API V1, Data Schema 2 and both historical migrations.
- Added one automatic sync protocol migration; older cloud clients must upgrade.
- Preserved existing trips, account permissions and cloud configuration.
- Updated PWA cache and regression tests.

## Known Limitations
- Still uses document-level revision and polling, not real-time per-row synchronization or offline edits.
- History starts at V0.8; attachments, account permissions and invitations are not restored with snapshots.
- Live Supabase, production GitHub Actions, and mobile validation remain pending.
