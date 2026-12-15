# TravelBook V0.5.0 — Architecture Optimization & Travel Tools

| Release information | Value |
|---|---|
| APP Version | 0.5.0 |
| DB API Version | 1 |
| Data Schema Version | 1 |
| Database migration required | YES — one-time API V1 baseline from V0.2–V0.4 |
| Cloud config update required | NO — preserve existing cloud-config.js |
| Existing data compatible | YES — schema 1 (JEJU 2027), backup first |
| Manual Supabase SQL | NO after one-time automatic deploy setup; manual alternative available |

## Architecture / Maintenance
- Decoupled app version from DB API and data schema; compatible future app updates require no new SQL.
- Added compatible optional field normalization and preservation of unknown JSON fields.
- Added optional gated GitHub Actions deployment with transactional migration ledger and SHA-256 checksums; applies only pending migrations, fails closed on SQL errors.
- Added Windows guided update script preserving cloud config and Git history.
- Published only allowlisted site files in custom workflow. The ZIP deliberately includes cloud-config.example.js rather than cloud-config.js.

## Travel tools
- Added self-contained offline HTML booklet and browser print-to-PDF view.
- Added on-demand Jeju forecast (Open-Meteo; up to 16 days, no fake long-term forecasts).
- Added private Storage for photos, receipts and PDF documents, with trip-scoped permissions and 10 MB file limit.
- Added requirement to remove private attachments before deleting a trip.
- Preserved V0.4 travel, planner, expense, settlement and collaboration features.

## Limitations / Verification
- Real Supabase migration, Storage RLS, GitHub workflow and mobile PWA verification require the user's deployment environment. No public bucket or offline cloud editing. JSON backup does not include attachments.
- Fixed trip dates, eight members and flights remain. Future incompatible changes still need a DB migration. V0.2–V0.4 cloud clients must update after baseline.
