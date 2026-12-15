# TravelBook V1.1.4 — Windows UTF-8 Updater Hotfix

- Fixed Windows CP950 subprocess decoding failures when reading UTF-8 Git output, including remote `core.js`.
- Captured Git stdout as bytes and decoded strictly as UTF-8; invalid output stops the update with a clear error.
- Added defensive version-output validation and safe diagnostic decoding.
- Enabled Python UTF-8 mode in `update.bat` (`py -3 -X utf8`).
- Preserved mandatory GitHub synchronization, clean-tree and version checks, migration integrity, remote rechecks, and non-force push.
- Passed 18 JavaScript suites and 24 Python tests, including three new encoding regressions with actual local Git repositories and simulated CP950 defaults.
- DB API 1 / Schema 2 / Sync 1 / Media 1 unchanged. No new SQL or cloud configuration required.

Windows BAT execution and production GitHub deployment remain pending. Application features are unchanged apart from version/cache metadata.
