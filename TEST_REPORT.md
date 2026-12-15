# TravelBook V1.0.0 — Release verification

## Passed in the release environment

- Node.js syntax checks: all main JS and JS maintenance scripts.
- 12 JavaScript suites: core, finance, planner, render, cloud, tools, multitrip, assistant, sync, media, currency, release. Includes original NT$107,095 airfare, 500 finance rounding cases, 12 currency symbols, historical accounting, optional fields, media caps/crop coordinates, conflict protection, viewer restrictions (mocked), history/trash (mocked), stale local-tab write prevention, stale auth refresh rejection, AbortController fallback and scope-specific service-worker behavior (mocked).
- Python unittest: 8 cases for migration script/checksum and updater allowlist/cleanup.
- Chromium actual DOM/canvas inline test (`tests/release_browser.py`): 320×700, 390×844 and 1280×900, page navigation, horizontal-overflow check, no page errors. At 390px: synthetic PNG file selection, real canvas crop and zoom, cover save, shopping creation, product image upload, receipt image upload, full-size preview and three saved image records in the in-memory storage stub. Preview is an inline local-mode render, not a production screenshot.
- Actual isolated Git repository and bare remote: V0.10 -> V1.0 via update.py, removal of a simulated leftover CLOUD_V0.9.md, preservation of cloud-config.js and custom-notes.md, all four migrations byte-identical, commit ancestry preserved, clean worktree and matching remote HEAD. Windows BAT itself was not executed.
- No new SQL. All four canonical migrations byte-identical to V0.10.

## Remaining deployment acceptance

- Chromium direct navigation (including intercepted test URL) blocked by ERR_BLOCKED_BY_ADMINISTRATOR. Service worker lifecycle was tested with mocked browser APIs, not real installation. Inline test uses in-memory storage, not actual browser persistence.
- Real iPhone/Android PWA installation, offline reload, touch interaction, native picker, and storage persistence still need device testing. HEIC conversion is not built in.
- No production GitHub or Supabase credentials were used. GitHub Actions, live multi-device cloud operations, RLS, Storage policies and migration ledger must be verified after deployment using a disposable trip. No production data or repository was modified.
- The local multi-tab check detects a changed saved snapshot before a write; it is not an atomic inter-tab locking protocol. Prefer a single active local edit tab.
- Cloud still uses full-document revision and polling, not WebSocket or offline writes. Unstored drafts are in memory; export them before switching or updating. JSON backup does not contain original cloud attachments, permissions or history.

## Canonical migration SHA-256 (unchanged)
f4b9ce201f97557ccca6dcb72677b3accaadb2ab10cb5601bb434e4cc72af7d2  supabase/migrations/20261215000100_api_v1.sql
a8d0c975e7b1c3dacf6df1141f46488278d5eadbe63c4a5454d60ba7ac3535e1  supabase/migrations/20261215000200_schema_v2.sql
5aabf1bf45bf96df1141d94c337e620d2c1d6ca37bb4efd7a0e49eb2bfb98e45  supabase/migrations/20261215000300_sync_v1.sql
a68e1abe3aa3385492a4c39bbfca32db34c58b338ec939070abf0a70a59439dd  supabase/migrations/20261215000400_media_v1.sql
