# Optional local test: pip install playwright; playwright install chromium; run a server on port 8765.
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--no-sandbox'])
    context=browser.new_context(viewport={'width':1280,'height':900},accept_downloads=True)
    page=context.new_page(); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:8765/');page.evaluate("if (!hasOpenBook()) { createLocal(C.demoSeed()); setTab('home'); }");page.wait_for_selector('.hero'); assert '107,095' in page.locator('main').inner_text()
    page.screenshot(path='desktop-preview.png',full_page=True)
    page.locator('#side-nav [data-tab=itinerary]').click(); page.locator('.planner-head [data-action=plan-add]').click();page.locator('[data-action=plan-custom]').click();page.locator('[name=title]').fill('測試景點');page.locator('[name=korean]').fill('제주');page.locator('#editor button[type=submit]').click();assert page.get_by_text('測試景點',exact=True).count()==1
    page.locator('#side-nav [data-tab=expenses]').click();page.locator('[data-action=edit-expense][data-id=""]').click();page.locator('[name=title]').fill('測試午餐');page.locator('[name=currency]').select_option('KRW');page.locator('[name=amount]').fill('40000');page.locator('[name=rate]').fill('0.023');page.locator('[name=payer]').select_option('m1');page.locator('[data-action=split-adults]').click();page.locator('#editor button[type=submit]').click();assert '108,015' in page.locator('main').inner_text()
    # V0.3: weight allocation + partial repayment. All values are synthetic.
    page.locator('[data-action=edit-expense][data-id=""]').click();page.locator('[name=title]').fill('加權測試');page.locator('[name=currency]').select_option('TWD');page.locator('[name=amount]').fill('101');page.locator('[name=payer]').select_option('m1');page.locator('[data-action=split-none]').click()
    for mid in ['m1','m2','m8']: page.locator(f'input[name=split][value={mid}]').check()
    page.locator('[name=method]').select_option('weight');page.locator('[data-allocation=m1]').fill('2');page.locator('[data-allocation=m2]').fill('2');page.locator('[data-allocation=m8]').fill('1');assert '41' in page.locator('#allocation-preview').inner_text();page.locator('#editor button[type=submit]').click();assert page.get_by_text('加權測試',exact=True).count()==1
    page.locator('[data-action=edit-repayment][data-id=""]').click();page.locator('[name=from]').select_option('m2');page.locator('[name=to]').select_option('m1');page.locator('[name=amount]').fill('10');page.locator('#editor button[type=submit]').click();assert '108,116' in page.locator('main').inner_text()
    page.locator('#side-nav [data-tab=shopping]').click();page.locator('[data-action=edit-shop]').click();page.locator('[name=title]').fill('測試伴手禮');page.locator('[name=event]').select_option('e3');page.locator('#editor button[type=submit]').click();assert page.get_by_text('測試伴手禮',exact=True).count()==1
    page.locator('#side-nav [data-tab=tasks]').click();page.locator('#task-t0').check();assert page.locator('#task-t0').is_checked()
    page.reload();page.locator('#side-nav [data-tab=tasks]').click();assert page.locator('#task-t0').is_checked()
    # V0.7: local assistant CRUD and persisted luggage warning.
    page.locator('#side-nav [data-tab=assistant]').click();page.locator('[data-action=edit-luggage]').click();page.locator('[name=owner]').select_option('m1');page.locator('[name=limit]').fill('20');page.locator('[name=actual]').fill('21.25');page.locator('#editor button[type=submit]').click();assert '超重 1.25 kg' in page.locator('main').inner_text()
    page.locator('[data-action=edit-packing]').click();page.locator('[name=title]').fill('測試衣物');page.locator('[name=qty]').fill('2');page.locator('[name=weight]').fill('0.25');page.locator('#editor button[type=submit]').click();page.locator('[data-action=assist-pack]').click();assert '已打包' in page.locator('main').inner_text()
    page.reload();page.locator('#side-nav [data-tab=assistant]').click();assert '超重 1.25 kg' in page.locator('main').inner_text();page.locator('[data-action=assist-section][data-id=analysis]').click();assert '每日支出' in page.locator('main').inner_text()
    page.locator('#side-nav [data-tab=settings]').click();with_download=page.expect_download();
    with with_download as info: page.locator('[data-action=export]').click()
    assert info.value.suggested_filename.endswith('.json')
    page.evaluate('navigator.serviceWorker.ready');page.wait_for_function('!!navigator.serviceWorker.controller');context.set_offline(True);page.reload();assert page.locator('.hero').count()==1;context.set_offline(False)
    phone=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);m=phone.new_page();m.goto('http://127.0.0.1:8765/');m.wait_for_selector('.hero');assert m.evaluate('document.documentElement.scrollWidth <= innerWidth');m.screenshot(path='mobile-preview.png',full_page=True);m.locator('#bottom-nav [data-tab=itinerary]').click();assert m.evaluate('document.documentElement.scrollWidth <= innerWidth');assert not errors,errors
    print('PASS: desktop, mobile, CRUD, KRW totals, persistence, export, offline reload; no page errors.');browser.close()
