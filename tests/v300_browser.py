"""Local UI smoke test. Install Playwright + Chromium and run python3 tests/v300_browser.py.
Uses a temporary HTTP server, blocks outside requests and never touches a real account.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(root)))
url = 'http://127.0.0.1:%d/' % server.server_port
Thread(target=server.serve_forever, daemon=True).start()

def check_page(page):
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    for key in ('#trip-switch', '#trip-save', '#help-link', '#trip-menu'):
        element = page.locator(key)
        if element.is_visible():
            box = element.bounding_box()
            assert box['x'] >= -1 and box['x'] + box['width'] <= page.viewport_size['width'] + 1, (key, box)

def stub(route):
    dest = route.request.url
    if dest.split('?')[0] == url + 'cloud-config.js':
        route.fulfill(status=200, content_type='text/javascript', body='window.TRAVELBOOK_CLOUD={};')
    elif dest.startswith((url,'data:','blob:')):
        route.continue_()
    else:
        route.abort()

def check_family_features(page):
    """Isolated browser context with all external requests blocked."""
    def submit_form():
        page.locator('#editor button[type="submit"]').click()
        page.locator('#dialog').wait_for(state='hidden')
    page.evaluate("setTab('tasks')")
    page.once('dialog',lambda dlg:dlg.accept())
    page.locator('button[data-action=prep-template][data-id=all]').click()
    page.wait_for_function("state.tasks.filter(t=>!t.owner).length===8")
    first=page.evaluate('state.members[0].id')
    page.locator('.prep-person').nth(1).click()
    page.locator('[data-action=prep-add]').click()
    page.locator('#editor [name=title]').fill('帶相機')
    page.locator('#editor [name=group]').select_option('__create_label__')
    page.locator('#editor [name=groupCustom]').fill('攝影')
    submit_form()
    page.locator('#prep-group').select_option(label='攝影')
    assert page.locator('[data-task]').count()==1
    page.locator('.prep-person').first.click()
    assert '攝影' not in page.locator('#prep-group').inner_text()
    check_page(page)
    page.evaluate("setTab('expenses')")
    page.locator('#budget-owner').select_option(first)
    page.locator('[data-action=edit-budget]').click()
    page.locator('#editor [name=budget]').fill('12000')
    submit_form()
    assert page.evaluate('state.members[0].budget')==12000
    check_page(page)
    page.evaluate("setTab('tools')")
    page.locator('[data-action=edit-contact]').click()
    page.locator('#editor [name=name]').fill('旅館')
    page.locator('#editor [name=phone]').fill('+886 2-1234-5678')
    submit_form()
    assert page.locator('.custom-contact a').get_attribute('href')=='tel:+886212345678'
    assert not page.locator('#book-contacts').is_checked()
    check_page(page)
    page.evaluate("setTab('ontrip')")
    page.locator('.ontrip-help summary').click()
    assert page.locator('.custom-contact a').is_visible()
    check_page(page)



def test_window(browser,width):
    ctx = browser.new_context(viewport={'width':width,'height':840},is_mobile=width<500,has_touch=width<500,
                              service_workers='block',color_scheme='dark' if width==390 else 'light')
    ctx.route('**/*', stub)
    errors=[]
    ctx.on('page', lambda p:p.on('pageerror',lambda e:errors.append(str(e))))
    page=ctx.new_page()
    page.set_default_timeout(7500)
    page.goto(url)
    page.locator('.book-welcome').wait_for()
    assert not page.locator('#trip-save').is_visible()
    assert page.evaluate("localStorage.getItem(TB.KEY)") is None
    check_page(page)
    # Local Demo opens once, survives cancellation, and can be removed from the shelf.
    page.locator('#main [data-action="pick-template"]').click()
    page.locator('#main [data-action="add-demo"]').click()
    page.locator('.hero').wait_for()
    for _ in range(2):
        page.locator('#trip-switch').click()
        page.locator('#trip-menu [data-action="pick-template"]').click()
        page.get_by_role('button',name='開啟本機 Demo',exact=True).click()
        page.locator('.hero').wait_for()
        assert page.evaluate("TB.localIds(localStorage).length") == 1
    page.locator('#trip-switch').click()
    page.locator('#trip-menu [data-tab="library"]').click()
    drop=page.locator('#main [data-action="remove-local-demo"]')
    assert drop.count()==1
    check_page(page)
    page.once('dialog',lambda dlg:dlg.dismiss())
    drop.click()
    assert page.evaluate("TB.localIds(localStorage).length")==1
    page.once('dialog',lambda dlg:dlg.accept())
    drop.click()
    page.locator('.book-welcome').wait_for()
    assert page.evaluate("TB.localIds(localStorage).length")==0
    page.locator('#main [data-action="new-trip"]').click()
    first='第一趟旅程 · 測試很長的旅程名稱自動縮排與恢復'
    page.locator('#editor [name="title"]').fill(first)
    page.locator('#editor button[type="submit"]').click()
    page.locator('.hero').wait_for()
    assert first in page.locator('#trip-switch').inner_text()
    page.locator('#trip-save').click()
    assert '已儲存至本機' in page.locator('#toast').inner_text()
    page.locator('#trip-switch').click()
    check_page(page)
    page.locator('#trip-menu [data-action="pick-template"]').click()
    page.locator('#main [data-action="trip-template"][data-id="korea"]').click()
    page.locator('#editor [name="title"]').fill('韓國旅行')
    page.locator('#editor button[type="submit"]').click()
    page.locator('.hero').wait_for()
    page.evaluate("setTab('itinerary');openAddPicker('region')")
    page.locator('#add-keyword').fill("Summer's House")
    page.locator('#add-keyword').press('Enter')
    page.locator('.photon-result').first.wait_for()
    assert '신성마을길 14-14' in page.locator('.photon-result').first.inner_text()
    check_page(page)
    page.locator('[data-action=addpick-insert]').first.click()
    page.wait_for_function("state.events.some(e=>e.lat==='33.4948988' && e.lng==='126.4893983')")
    page.evaluate("setTab('travel');editor('hotel')")
    page.locator('#geo-query').fill('14-14, Sinseongmaeul-gil')
    page.locator('#geo-query').press('Enter')
    page.locator('.geo-hit').first.click()
    assert page.locator('#editor [name=name]').input_value()=="Summer's House"
    page.locator('#editor button[type="submit"]').click()
    page.wait_for_function("state.hotels.some(h=>h.lat==='33.4948988')")
    page.locator('#trip-switch').click()
    page.locator('#trip-menu [data-action="open-local"][data-id="first"]').click()
    page.wait_for_function("tab==='home'&&state.trip.title.startsWith('第一趟旅程')")
    page.evaluate("setTab('expenses')")
    page.close()
    back=ctx.new_page()
    back.goto(url)
    back.locator('#main[data-page=home] .hero').wait_for()
    assert first in back.locator('#trip-switch').inner_text()
    assert back.evaluate("TB.localIds(localStorage).length") == 2
    check_page(back)
    check_family_features(back)
    assert not errors,errors
    ctx.close()
    print('PASS',width)

try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
        for w in [320,390,768,1280]:
            test_window(b,w)
        b.close()
finally:
    server.shutdown()
    server.server_close()

