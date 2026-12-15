# TravelBook V0.9.0 — Release Candidate

## Release Information
- APP Version: 0.9.0
- DB API: 1 / Data Schema: 2 / Sync Protocol: 1 / Media Capability: 1
- Database Migration Required: YES (automated via existing gated deployment)
- Manual Supabase Operation: NO with existing automatic deployment
- Cloud Config Update Required: NO

## New Features
- Click the home cover to choose an image; preview, zoom and position the crop before saving, or restore the default cover.
- Add multiple product photos and receipt images directly to shopping and expense cards.
- Add photos directly to itinerary and favorite-place cards.
- View image thumbnails and full-size previews; cloud receipt PDFs can be downloaded.
- Show existing linked itinerary and expense attachments in their cards.
- Store cloud files privately with the existing Storage permissions; local images are compressed and included in local JSON backups within a bounded size.

## Release Candidate Hardening
- Added media validation, size limits, target checks, same-cover conflict protection, and cross-trip media isolation.
- Preserved previous migration checksums and added media capability validation to prevent stale clients from overwriting new data.
- Kept image references when retaining historical files; deleting a record removes its associations.
- Updated the user-oriented README, PWA asset list, updater and regression tests.

## Known Limitations
- HEIC requires conversion. Local PDF upload is not supported. Cloud files are not included in JSON backups or offline booklet exports.
- Cover crops may vary slightly with the display ratio; cloud file previews require internet access.
- Removing a media association does not delete cloud originals. Old clients must upgrade.
- Live Supabase, deployment, mobile and actual browser acceptance are pending; release candidate only.
