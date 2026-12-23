"""Optional local upgrade test. Supply an extracted TravelBook V4.3.0 folder as argument.
Serve both builds under one temporary origin. No external requests or real account needed.
"""
import os
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer
import sys
from playwright.sync_api import sync_playwright
from v400_browser import ROOT, StaticSite


def upgrade(previous):
    if not (previous/'core.js').is_file() or "const VERSION='4.3.0'" not in (previous/'core.js').read_text('utf-8'):
        raise SystemExit('Pass the directory containing V4.3.0 core.js')
    current = previous

    class VersionedSite(StaticSite):
        def __init__(self, *args):
            super().__init__(*args, directory=str(current))

    with ThreadingHTTPServer(('127.0.0.1', 0), VersionedSite) as srv:
        Thread(target=srv.serve_forever, daemon=True).start()
        address = 'http://127.0.0.1:%d/' % srv.server_port
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None)
                ctx = browser.new_context(viewport={'width':390,'height':844}, locale='zh-TW')
                ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(address) else r.abort())
                page = ctx.new_page()
                errors = []
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.set_default_timeout(20000)
                page.goto(address)
                page.wait_for_function("!!navigator.serviceWorker.controller && TB.VERSION==='4.3.0'")
                page.evaluate("""() => {
                    createLocal(C.demoSeed(),'',true);
                    const book=C.demoSeed();
                    book.trip.title='照片測試 · 親子自駕';
                    book.trip.subtitle='升級前建立的本機旅程';
                    book.members[0].budget=21000;
                    book.events[0].title='出發前的大合照';
                    createLocal(book);
                    setTab('home');
                }""")
                page.locator('.hero-change').first.click()
                page.locator('#media-input').set_input_files(str(ROOT/'assets/icon-192.png'))
                page.locator('#media-preview').wait_for(state='visible')
                page.locator('[data-action="media-save"]').click()
                page.locator('.hero-photo').wait_for()
                page.evaluate("setTheme('dark')")
                records = "()=>C.localIds(localStorage).sort().map(id=>[id,localStorage.getItem(C.localBookKey(id))])"
                before = page.evaluate(records)
                assert len(before)==2 and any('data:image/jpeg;base64,' in x[1] for x in before)
                current = ROOT
                page.evaluate("async()=>{const r=await navigator.serviceWorker.ready;window.testRegistration=r;await r.update()}")
                page.wait_for_function("!!window.testRegistration?.waiting")
                page.evaluate("""async()=>{
                    waitingWorker=window.testRegistration.waiting;
                    waitingWorker.postMessage('SKIP_WAITING');
                }""")
                page.wait_for_function("typeof TB!=='undefined' && TB.VERSION==='4.4.0'")
                page.locator('.journal-hubs').wait_for()
                assert page.evaluate(records)==before
                assert page.evaluate('state.members[0].budget')==21000
                assert page.evaluate('state.events[0].title')=='出發前的大合照'
                assert page.evaluate('document.documentElement.dataset.theme')=='dark'
                assert page.evaluate("caches.keys().then(keys=>keys.some(k=>k.endsWith(':4.4.0'))&&!keys.some(k=>k.endsWith(':4.3.0')))")
                ctx.set_offline(True)
                page.reload()
                page.locator('.journal-hubs [data-tab=album]').click()
                page.locator('.album-print img').wait_for()
                page.wait_for_function("document.querySelector('.album-print img').naturalWidth>0")
                assert page.locator('.album-print').count()==1
                assert page.evaluate(records)==before
                assert not errors,errors
                print('PASS: same origin V4.3.0 -> V4.4.0. Two unchanged local records, budget, title, cover, dark theme, old cache retired, album opens offline.')
                browser.close()
        finally:
            srv.shutdown()


if __name__ == '__main__':
    upgrade(Path(sys.argv[1]).resolve())

