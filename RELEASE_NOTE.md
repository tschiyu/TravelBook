# TravelBook V1.5.4 — Multilingual Search & Member Preparation

- Added regional multilingual place-name aliases, including 史努比 / Snoopy Garden / 스누피가든, with bounded Photon lookups.
- Added optional Wikipedia multilingual title fallback after an unsuccessful Chinese search (short queries require explicit search). Candidate coordinates still come from Photon.
- Fixed overlapping travel-mode date labels with two-line horizontally scrollable tabs and active-date visibility.
- Hardened responsive layout across major pages and retained the V1.5.3 expense form improvements.
- Added individual member preparation lists, shared tasks, progress counts and reusable eight-item checklists. Existing tasks and completion are preserved.
- Retained free, keyless services, safe Git synchronization, existing data schema and all six migrations. No new SQL or secrets.

Live external services, production Supabase and iPhone Safari acceptance remain pending.
