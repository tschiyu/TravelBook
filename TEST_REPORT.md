# V1.5.0 Test Report

- JavaScript: 20 regression suites passed (excludes live cloud test).
- Python: 26 tests passed, including actual isolated Git repositories and migration tooling.
- Chromium: final inline browser acceptance passed at 320, 390 and 1280 px. Actual HTML/CSS/JS; synthetic in-memory storage and mocked external services. Checked layout, quick-add sheet, grouped More/Settings, collapsed finance sections, trip templates, map mode/drag/zoom, regional lookup, confirmed insertion and deletion, batch road query, compact forms and hidden-field preservation, image and receipt upload, DM filtering, member deletion, offline booklet markup/print styling and existing accounting. First itinerary card in test: about 222 px at 390 px, 277 px at 320 px, 234 px at 1280 px (sample content, varies with data).
- Six canonical SQL migrations byte-for-byte unchanged from V1.4.1. Existing database API/schema/sync/media versions preserved. No paid API added.
- Production Supabase, GitHub deployment, native iPhone/Android PWA, real public network services and actual device touch behavior remain pending. No production repository or data was changed.
- UI redesign retains existing functional modules, not a backend rewrite. Public place/route coverage, session-only travel completion and local single-trip constraints remain unchanged.
