"""Test actual travel-book export from application UI; optionally save preview and PDFs."""
import os,sys,base64,io
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from PIL import Image
from v400_browser import ROOT, StaticSite

OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None
if OUT:OUT.mkdir(parents=True,exist_ok=True)

def photos():
    im=Image.open(ROOT/'assets/jeju-journal.webp').convert('RGB')
    w,h=im.size
    boxes=[(0,0,w,h//2)]+[(i*w//3,j*h//4,(i+1)*w//3,(j+1)*h//4) for j in (2,3) for i in range(3)]
    data=[]
    for box in boxes:
        img=im.crop(box);img.thumbnail((850,520));out=io.BytesIO();img.save(out,format='JPEG',quality=81)
        data.append('data:image/jpeg;base64,'+base64.b64encode(out.getvalue()).decode())
    return data

def run(browser,url,w):
    ctx=browser.new_context(viewport={'width':w,'height':844 if w<500 else 950},is_mobile=w<500,has_touch=w<500,locale='zh-TW',accept_downloads=True)
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) or r.request.url.startswith('blob:') else r.abort())
    p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept())
    p.goto(url);p.locator('.sample-link').wait_for()
    p.evaluate("""data=>{
      const s=C.demoSeed();
      s.trip.title='濟州島五天四夜 · DEMO';s.trip.subtitle='示範旅遊書｜照片為 AI 風景示意，行程及金額為範例';
      const m=(id,type,target,src)=>({id,type,target,kind:'photo',src,name:'',label:'AI 風景示意圖'});
      s.media=[m('bookcov','cover','cover',data[0])];
      const market=s.events.find(e=>e.title==='東門市場');if(market)market.category='餐飲';
      s.events[0].durationManual=true;s.events.find(e=>e.title==='濟州國際機場出發').durationManual=true;
      s.events[0].sourcePlace=s.places[0].id;
      s.media.push(m('bookshared','place',s.places[0].id,data[1]));
      [['綠茶',2],['瀑布',3],['燈塔',4],['東門市場',5],['海岸步道',6]].forEach(([term,i])=>{const x=s.events.find(e=>e.title.includes(term));if(x)s.media.push(m('bookevent'+i,'event',x.id,data[i]));});
      s.media.push(m('bookshop','shop',s.shopping[0].id,data[5]));
      createLocal(s);setTab('tools');
    }""",photos())
    panel=p.locator('#printbook-panel');panel.wait_for()
    assert panel.get_by_text('紙本旅遊書 / PDF').is_visible()
    assert p.locator('#printbook-size').input_value()=='A5'
    for name in ('cover','photos','budget'):p.locator('#printbook-'+name).check()
    if OUT and w==390:
        panel.scroll_into_view_if_needed();p.screenshot(path=str(OUT/'v420_options.png'))
    before=p.evaluate('JSON.stringify(state)')
    with p.expect_popup() as pop:
        panel.locator('[data-action=tool-printbook-preview]').click()
    preview=pop.value;preview.wait_for_url('blob:**');preview.locator('.cover h1').wait_for()
    preview.evaluate('document.fonts.ready')
    assert preview.locator('img.cover-photo').evaluate('e=>e.naturalWidth>0')
    assert preview.locator('#spots-1 img').count()>=1
    assert preview.locator('#budget').count()==1
    assert preview.locator('#contents a').count()>10
    assert preview.locator('.route-figure').count()>=5
    assert p.evaluate('JSON.stringify(state)')==before
    assert preview.locator('body').evaluate('e=>e.scrollWidth<=document.documentElement.clientWidth+1')
    preview.evaluate('window.print=()=>{window.__printCalled=true}')
    preview.get_by_role('button',name='列印／另存 PDF').click()
    assert preview.evaluate('window.__printCalled')
    if OUT and w==390:
        preview.screenshot(path=str(OUT/'v420_preview.png'))
    if OUT and w==1280:
        preview.pdf(path=str(OUT/'demo-a5.pdf'),print_background=True,prefer_css_page_size=True)
    preview.close()
    if w==390:
        p.wait_for_function("!!navigator.serviceWorker.controller")
        assert p.evaluate("caches.keys().then(async keys=>{const cache=await caches.open(keys.find(k=>k.endsWith(':4.4.0')));return !!(await cache.match(new URL('travelbook-print.js',location.href).href))})")
        ctx.set_offline(True)
        p.reload();p.wait_for_function("typeof TBPrintBook!=='undefined'&&typeof state!=='undefined'")
        p.evaluate("setTab('tools')")
        panel=p.locator('#printbook-panel');panel.wait_for()
        assert p.evaluate('JSON.stringify(state)')==before
        for name in ('cover','photos'):p.locator('#printbook-'+name).check()
        with p.expect_download() as localdl:panel.locator('[data-action=tool-printbook-html]').click()
        assert 'data:image/jpeg' in Path(localdl.value.path()).read_text('utf-8')
    # A downloadable standalone edition, switch all optional sections off, A4 forest.
    p.locator('#printbook-size').select_option('A4');p.locator('#printbook-theme').select_option('forest')
    for name in ('cover','photos','budget','prep','food','shopping','notes','maps','contacts'):
        p.locator('#printbook-'+name).uncheck()
    with p.expect_download() as dl:panel.locator('[data-action=tool-printbook-html]').click()
    download=dl.value
    assert download.suggested_filename=='TravelBook-A4-Guide.html'
    html=Path(download.path()).read_text('utf-8')
    assert 'size:A4 portrait' in html and 'id="day-5"' in html and 'id="budget"' not in html and 'data:image' not in html
    offline=ctx.new_page();offline.set_content(html)
    assert offline.locator('#contents a').count()>5
    if OUT and w==1280:offline.pdf(path=str(OUT/'demo-a4.pdf'),print_background=True,prefer_css_page_size=True)
    assert p.evaluate('JSON.stringify(state)')==before and not errors,errors
    print('PASS',w,'A5 preview, linked photo, map, print button, A4 standalone download, options, unchanged state',flush=True)
    ctx.close()

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),StaticSite) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None)
            for w in (390,320,1280):run(browser,'http://127.0.0.1:%d/'%server.server_port,w)
            browser.close()
        server.shutdown()
