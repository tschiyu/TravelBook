# V1.7.0 Test Report

Baseline: V1.6.0. No production account, database or GitHub deployment was modified.

| Test | Result |
|---|---|
| Node JavaScript regression suites (excluding cloud_live) | 26/26 PASS |
| Python unittest migration/updater integration | 27/27 PASS |
| Chromium 320 / 390 / 430 / 768 / 1280 px | 5/5 PASS |
| Direct event actions, exactly one edit/delete/move-up/move-down/add-shop/add-expense control | PASS |
| Star on left of title; add/remove shared favorite with state verification; existing data retained | PASS |
| Conservative matching; no duplicate favorite, other-place homonym not matched | PASS |
| First and last stop controls; existing reorder tests | PASS |
| Photo chooser full card width and direct upload action | PASS |
| Shop controls not hidden; edit action unique | PASS |
| Light/dark page layout: 15 pages checked at each width, horizontal overflow check | PASS |
| Shop FX and conversion; default auto route and opt-out | PASS (service doubles) |
| 31 Demo stops; timezone-adjusted flights; no flight road routing | PASS |
| PDF release version, 18 pages, 16 chapter targets, 16 return-to-contents links, bookmarks | PASS |
| PDF page rendering and visual review | PASS |
| Existing six SQL files | Byte-identical to V1.6.0 |
| Production services and physical devices | Not tested |

Browser: `python tests/v170_browser.py <output-directory>` uses real Chromium and deterministic storage/service doubles (Supabase, Frankfurter, Open-Meteo, OSRM, Photon, MapLibre). Existing full historical browser workflows were not all rerun; latest browser test covers current unified controls, two themes, 15 pages and recent FX/route behavior, but does not replace iOS Safari testing. The guide was regenerated from current screenshots and its navigation targets were checked with a PDF parser. `cloud_live.test.js` was not executed. Git integrations use isolated repositories. Windows BAT execution is pending. Existing authenticated cloud sharing and read-only controls are retained; no real remote database or production accounts were accessed. Removing a shared favorite deletes its collection metadata, votes and attachment references, while keeping itinerary, expenses and products. All changed code passed regression and source syntax checks. The PDF release gate checks metadata and outline/link markers; semantic content requires review on every release.
