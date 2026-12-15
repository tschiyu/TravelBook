# TravelBook V1.1.4 Test Report

- PASS: 18 JavaScript regression suites, same list as deployment workflow, including version and PWA cache updates.
- PASS: 24 Python tests (previous 21 plus 3 encoding regressions).
- PASS: actual Git remote core.js containing Chinese, won/euro symbols and emoji cannot be decoded as CP950; updated tool completes release when subprocess default text encoding is patched to CP950.
- PASS: Unicode filename survives sync and exact UTF-8 path decoding under simulated CP950 default.
- PASS: invalid UTF-8 output and missing version text stop explicitly (no silent replacement of verification data).
- PASS: prior safe sync tests (dirty tree, ahead/diverged, stale/equal ZIP, concurrent remote modification, normal push rejection, config/custom file retention, cleanup, ignored collision and hidden index flags).
- PASS: four historical SQL migrations remain byte-identical to V1.1.3.
- PASS: release file manifest and ZIP integrity.

Scope: actual Git commands on Linux with temporary bare remotes and independent clones; CP950 is simulated, not a Windows host. The Windows BAT launcher has not been executed on Windows. Production GitHub, Supabase, browser and native PWA were not rerun for this updater-only hotfix. No production repository/database was modified. Application behavior is unchanged from V1.1.3 except version/cache metadata.
