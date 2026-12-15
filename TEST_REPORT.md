# TravelBook V1.5.4 Test Report

Baseline V1.5.3. DB API 1 / Data schema 2 / Sync 1 / Media 1; no new SQL.

- JavaScript: 22 local suites PASS (cloud_live excluded). Added prep_search.test.js covering aliases, regional area variants, geographically grounded Wikipedia titles, independent member tasks, idempotent template creation, concurrent template merge, separate completion merge and copy reset.
- Python: 26 unittest tests PASS, including update/migration guards.
- Chromium embedded page (actual HTML/CSS/JS, mocked storage/services): 320, 390, 430, 768, 1280 px PASS. Sixteen pages checked for horizontal overflow including actual place detail; travel day buttons checked for text and rectangle overlap and active-day visibility. Tested adding all member templates, repeat creation, independent completion, member-select and new task ownership, Snoopy alias lookup and automatic unknown Chinese query fallback. Long trip title checked on travel page.
- Existing expense_browser.py: 320,390,1280 px PASS after layout changes, covers expense form and 13 additional editors, dates, FX mocks, manual override, sliders and receipt upload. This was run before final pure-logic alias fallback and stable prep IDs changes; those changes separately passed new browser/core tests.
- Six migration files byte-identical to V1.5.3.
- Actual Photon lookup attempt failed with DNS resolution error in execution environment. Wikipedia/Photon results in browser test are mocks, not live geographic validation. No native iPhone Safari, live Supabase, production Pages or real WebGL acceptance in this run.
- No paid APIs, no new secrets. Existing shared role model retained; member preparation records are independent per traveler, not private per-user access controls.
