# TravelBook V0.3.0 — Advanced Expense & Settlement

## New Features
- Family group labels, family member quick selection and group net balance overview.
- Equal, integer-weight and exact TWD allocation with live per-member preview.
- Payment method, receipt reference and private HTTPS receipt links.
- Expense date/category/keyword filters and expanded allocation details.
- Repayment ledger with partial repayments, suggested transfer prefill, member paid/share/sent/received/net breakdown.
- Separate expense and settlement CSV exports; repayments excluded from trip spending.
- Backward-readable V0.1/V0.2 schema-1 JSON; cloud revision and role protection retained.
- Supabase V0.2 → V0.3 migration and client compatibility guard.

## Upgrade
Back up JSON and cloud-config.js. Existing Supabase projects run migrate_v0.2_to_v0.3.sql; new projects run setup.sql only. Update all devices. Local-only mode needs no SQL. Do not overwrite configured public URL/key with the template.

## Known Limitations
Receipt image upload, live FX, auto conflict merging, and full server schema validation are not included. Live Supabase and real-device tests remain pending. Older clients cannot use migrated cloud data. Do not import V0.3 backups into older versions.
