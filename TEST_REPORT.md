# V1.4.0 test report

Baseline: V1.3.3; cumulative upgrade. No database schema changes.

| Test | Result |
|---|---|
| JavaScript regression suites (excluding live cloud) | 19/19 PASS |
| Python migration and update tests (isolated real Git repositories) | 26/26 PASS |
| Chromium inline 320 / 390 / 1280 px | 3/3 PASS |
| Template defaults, actual template creation and no inherited expenses | PASS |
| Map zoom, pan, drag, fit and mocked Wikipedia result | PASS |
| Place detail view and photo / receipt / shopping UI | PASS |
| Travel mode next stop, temporary completion and prefilled expense | PASS |
| All six historical SQL files compared byte-for-byte to V1.3.0 | 6/6 PASS |
| Live external services / Supabase / production deployment / native PWA | Pending |

Actual HTML/CSS/JS browser tests used in-memory synthetic storage and mocked external services; no production database or repository was modified. Map test coordinates and Wiki results are synthetic, not verified travel locations. No actual phone, live network or service worker installation validation.

## Browser output

```text
PASS: 390px trip library, template form and creation
PASS: 390px map zoom, pan, drag, reset and mocked wiki search
PASS: 390px place detail page
PASS: 390px travel mode next stop and quick expense
PASS: 390px first itinerary card=220px, photo=79px
PASS: 390px itinerary/map switch, one-step name and favorite insertion, duplicate protection
PASS: 390px compact editor, hidden values retained, native validation opens section, expense defaults and settings
PASS: roadmap estimate display, member deletion form, 5-day offline booklet DOM and print stylesheet
PASS: map studio search/pin, mocked road request, booklet options
PASS: private photo upload, external product/image search, legacy key ignored, no paid controls
PASS: 390px UI and navigation
PASS: 320px trip library, template form and creation
PASS: 320px map zoom, pan, drag, reset and mocked wiki search
PASS: 320px place detail page
PASS: 320px travel mode next stop and quick expense
PASS: 320px first itinerary card=267px, photo=79px
PASS: 320px itinerary/map switch, one-step name and favorite insertion, duplicate protection
PASS: 320px compact editor, hidden values retained, native validation opens section, expense defaults and settings
PASS: 320px UI and navigation
PASS: 1280px trip library, template form and creation
PASS: 1280px map zoom, pan, drag, reset and mocked wiki search
PASS: 1280px place detail page
PASS: 1280px travel mode next stop and quick expense
PASS: 1280px first itinerary card=180px, photo=86px
PASS: 1280px itinerary/map switch, one-step name and favorite insertion, duplicate protection
PASS: 1280px compact editor, hidden values retained, native validation opens section, expense defaults and settings
PASS: 1280px UI and navigation
```
