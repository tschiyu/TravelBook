"""Optional Playwright smoke test. Run locally with Chromium and no live travel services.
python tests/poster_browser.py [guide-screenshot-folder]
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os, shutil, struct, sys, threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else None
if OUT:
    OUT.mkdir(parents=True, exist_ok=True)


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = 'http://127.0.0.1:%s/' % server.server_port
        try:
            with sync_playwright() as pw:
                executable = os.environ.get('TB_CHROMIUM') or shutil.which('chromium') or shutil.which('google-chrome')
                browser = pw.chromium.launch(**({'executable_path': executable} if executable else {}))
                for w,h in [(320,700),(390,844),(1280,900)]:
                    context = browser.new_context(viewport={'width':w,'height':h}, accept_downloads=True,
                        color_scheme='dark' if w==320 else 'light',service_workers='block')
                    def handle(route):
                        if route.request.url == url+'cloud-config.js':
                            return route.fulfill(content_type='text/javascript',body='')
                        if route.request.url.startswith(url):
                            return route.continue_()
                        return route.abort()
                    context.route('**/*', handle)
                    page = context.new_page()
                    page.set_default_timeout(14000)
                    errors = []
                    page.on('pageerror', lambda exc: errors.append(str(exc)))
                    page.goto(url,wait_until='domcontentloaded')
                    page.evaluate("if (!hasOpenBook()) { createLocal(C.demoSeed()); setTab('home'); }")
                    page.locator('.hero').wait_for()
                    page.evaluate("smartRoadSet(false); setTab('itinerary'); day=3; planView='map'; render()")
                    page.locator('button[data-action="travel-print"]:visible').first.click()
                    def check(name,expected):
                        page.locator('#poster-canvas:not([hidden])').wait_for()
                        assert page.locator('#poster-dialog').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
                        assert page.locator('#poster-canvas').evaluate('el=>el.width') == 2160
                        assert '未載入' not in page.locator('#poster-message').text_content()
                        with page.expect_download() as info:
                            page.locator('#poster-save').click()
                        result=info.value
                        assert expected in result.suggested_filename
                        with open(result.path(),'rb') as f:
                            assert f.read(8)==b'\x89PNG\r\n\x1a\n'
                            f.seek(16)
                            assert struct.unpack('>I',f.read(4))[0]==2160
                        if OUT and w==390:
                            result.save_as(OUT/(name+'.png'))
                    check('jeju_day','Day04')
                    page.locator('#poster-customize').click()
                    assert page.locator('#poster-icons button').count()==57
                    assert page.locator('#poster-dialog').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
                    page.locator('#poster-icons button[data-stamp="57"]').click()
                    page.locator('#poster-canvas:not([hidden])').wait_for()
                    page.locator('#poster-customize').click()
                    assert page.locator('#poster-icons button[data-stamp="57"]').get_attribute('aria-pressed')=='true'
                    page.locator('#poster-reset').click()
                    page.locator('#poster-canvas:not([hidden])').wait_for()
                    assert page.locator('#poster-theme option').count()==9
                    assert not page.locator('#poster-streets').is_checked()
                    page.locator('#poster-theme').select_option(value='winter')
                    check('jeju_winter','Day04')
                    assert '雪國小鎮' in page.locator('#poster-message').text_content()
                    page.locator('#poster-theme').select_option(value='auto')
                    page.locator('#poster-canvas:not([hidden])').wait_for()
                    page.locator('#poster-zoom').click()
                    assert page.locator('#poster-zoom').get_attribute('aria-pressed') == 'true'
                    page.locator('#poster-all').click()
                    check('jeju_overview','Overview')
                    page.locator('#poster-day').select_option(value='0')
                    check('jeju_arrival','Day01')
                    page.locator('#poster-close').click()
                    page.locator('#poster-dialog').wait_for(state='hidden')
                    assert page.evaluate('day')==3
                    assert not errors,errors
                    context.close()
                browser.close()
        finally:
            server.shutdown()
    print('PASS: dialog, zoom and PNG exports in three viewports.')


if __name__=='__main__':
    main()
