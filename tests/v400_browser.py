"""V4 UI and offline smoke test. Optional first argument is the guide screenshot directory.
Only a temporary local HTTP server is contacted. Both accounts and weather are simulated.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
import os
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else None


class StaticSite(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if urlsplit(self.path).path == '/cloud-config.js':
            self.send_response(200)
            self.send_header('Content-Type', 'application/javascript')
            self.end_headers()
            self.wfile.write(b'window.TRAVELBOOK_CLOUD={};')
            return
        super().do_GET()


def check(browser, url, width):
    ctx = browser.new_context(viewport={'width': width, 'height': 844 if width < 500 else 940},
                              locale='zh-TW', device_scale_factor=2 if OUT and width == 390 else 1,
                              has_touch=width < 500, is_mobile=width < 500)

    def route_request(route):
        addr = route.request.url
        if addr.startswith(url):
            route.continue_()
        elif addr.startswith('https://api.open-meteo.com/v1/forecast'):
            route.fulfill(json={'current': {'temperature_2m':18.4, 'weather_code':2,
                                            'is_day':1, 'time':'2026-12-21T09:30'}})
        else:
            route.abort()

    ctx.route('**/*', route_request)
    errors = []
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(11000)
    page.goto(url)
    el = page.locator
    page.wait_for_function("!!navigator.serviceWorker.controller")
    page.add_style_tag(content='#toast{display:none!important}')

    def screen(name):
        page.evaluate('document.fonts.ready')
        page.wait_for_function("Array.from(document.querySelectorAll('#main img[src]')).every(img=>img.naturalWidth>0)")
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), (name, width)
        if OUT and width == 390:
            OUT.mkdir(exist_ok=True, parents=True)
            page.evaluate('window.scrollTo(0,0)')
            page.screenshot(path=str(OUT/(name+'40.png')), animations='disabled')

    def attach(label, cover=False):
        el('#media-input').set_input_files(str(ROOT/'assets/icon-512.png'))
        el('#media-preview').wait_for(state='visible')
        if cover:
            el('#crop-fit[aria-pressed=true]').wait_for()
            el('#crop-fill').click()
            el('#crop-zoom').fill('1.3')
        else:
            el('#media-label').fill(label)
        el('#media-dialog [data-action=media-save]').click()
        el('#media-dialog').wait_for(state='hidden')

    el('.sample-link').wait_for()
    screen('welcome')
    el('.sample-link').click()
    el('.postcard').wait_for()
    el('#cover-weather').get_by_text('18°C · 多雲').wait_for()
    assert el('.journal-hubs button').count() == 4
    assert el('.home-day').count() > 0
    screen('home')
    page.evaluate("setTheme('dark');setTab('home')")
    screen('night')
    page.evaluate("setTheme('light');setTab('templates')")
    screen('templates')
    page.evaluate("setTab('home')")
    el('.journal-hubs [data-tab=album]').click()
    el('.album-empty').wait_for()
    assert not el('.album-print').count()
    screen('empty')
    page.evaluate("setTab('home')")
    el('.home-day').first.click()
    el('[data-event-row]').first.wait_for()
    screen('day')

    # Add demonstration records in memory for the guide only. Do not ship them as trip data.
    if OUT and width == 390:
        page.evaluate("""async () => {
          const art = new Image();
          art.src='assets/jeju-journal.webp';
          await art.decode();
          const c=document.createElement('canvas'); c.width=344; c.height=258;
          const w=art.width/3,h=art.height/4;
          const entries=[[/台中(?:國際)?機場出發/,1],[/東門市場/,5],[/涯月/,6],[/綠茶/,2],[/瀑布/,3],[/涉地可支|燈塔/,4]];
          const old=state.media;
          state.media=entries.map(([re,n],i)=>{
            const e=state.events.find(it=>re.test(it.title));
            if(!e)return null;
            c.getContext('2d').drawImage(art,((n-1)%3)*w+3,(2+Math.floor((n-1)/3))*h+3,w-6,h-6,0,0,c.width,c.height);
            return {id:'sample'+i,kind:'photo',type:'event',target:e.id,src:c.toDataURL('image/jpeg',.85),name:'',label:e.title};
          }).filter(Boolean);
          window.restoreGuideData=()=>{state.media=old;delete window.restoreGuideData;};
          setTab('album');
        }""")
        screen('album')
        page.evaluate("restoreGuideData();setTab('itinerary')")
    el('[data-action=locphoto-choose]').first.click()
    el('.loc-photo-chooser [data-action=media-add]').first.click()
    attach('我的旅行紀念')
    el('.loc-photo-preview').first.wait_for()
    el('nav [data-tab=home]:visible').click()
    el('.home-day .day-shot').first.wait_for()
    el('.hero-change').first.click()
    attach('藍色封面', cover=True)
    el('.hero-photo').wait_for()
    screen('framed')
    el('.journal-hubs [data-tab=album]').click()
    assert el('.album-print').count() == 2
    el('.album-print').last.click()
    el('.media-full-image').wait_for()
    assert el('#media-title').inner_text() == '我的旅行紀念'
    el('#media-dialog [data-action=media-close]').click()
    page.evaluate("setTheme('dark');setTab('album')")
    screen('view')
    assert page.evaluate("caches.keys().then(keys=>keys.some(k=>k.endsWith(':4.0.0')))")
    ctx.set_offline(True)
    page.reload()
    page.wait_for_function("typeof TB !== 'undefined' && TB.VERSION==='4.0.0'")
    page.evaluate("setTab('home')")
    el('.hero-photo').wait_for()
    el('.journal-hubs [data-tab=album]').click()
    assert el('.album-print').count() == 2
    screen('offline')
    for path in ['assets/jeju-journal.webp', 'assets/companion.webp', 'assets/TravelBook_User_Guide.pdf']:
        assert page.evaluate("p=>fetch(p).then(r=>r.ok && r.blob()).then(b=>b.size>0)",path)
    assert not errors, errors
    ctx.close()
    print('PASS',width,'V4 home and shortcuts, real file input, photo priority, viewer, offline reload and bundled PDF')


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(StaticSite, directory=str(ROOT))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
                for w in [390,320,430,768,1280]:
                    check(browser, 'http://127.0.0.1:%d/' % server.server_port, w)
                browser.close()
        finally:
            server.shutdown()

