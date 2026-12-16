"""V1.5.1 inline Chromium acceptance. Real DOM and canvas, synthetic in-memory storage.
No network, SW registration, cloud or real browser storage verification.
Run: python tests/release_browser.py [preview-directory]
"""
import base64, io, os, re, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None
html=(ROOT/'index.html').read_text();html=re.sub(r'<link[^>]+>','',html);html=re.sub(r'<script[^>]+></script>','',html)
css=(ROOT/'style.css').read_text()
for name in ['jeju.svg','icon-192.png']:
    mime='image/svg+xml' if name.endswith('.svg') else 'image/png'
    data='data:'+mime+';base64,'+base64.b64encode((ROOT/'assets'/name).read_bytes()).decode()
    html=html.replace('assets/'+name,data);css=css.replace('assets/'+name,data)
# Embed actual CSS/JS; preserve original deferred script order. No network or storage claims.
html=html.replace('</head>','<style>'+css+'</style></head>')
js="""for(const name of ['localStorage','sessionStorage']){const m=new Map();Object.defineProperty(window,name,{value:{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}})};window.TRAVELBOOK_CLOUD={};"""
# Hero uses CSS assets path; scripts reference no required remote assets in local mode.
order=['core.js','cloud.js','sync.js','cloud-ui.js','planner.js','tools.js','assistant.js','media.js','app.js']
image=Image.new('RGB',(1200,800),'#8abdb0');ImageDraw.Draw(image).rectangle((400,0,800,800),fill='#eead66');buf=io.BytesIO();image.save(buf,'PNG');sample={'name':'sample.png','mimeType':'image/png','buffer':buf.getvalue()}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(390,844),(320,700),(1280,900)]:
        context=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500)
        page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html,wait_until='domcontentloaded');page.add_script_tag(content=js)
        for f in order:page.add_script_tag(content=(ROOT/f).read_text())
        page.evaluate("if (!hasOpenBook()) { createLocal(C.demoSeed()); setTab('home'); }")
        page.locator('.hero').wait_for();assert page.evaluate('state.events.length')==30
        assert 'DEMO' in page.locator('.hero').inner_text()
        if OUT and width==390:page.screenshot(path=str(OUT/'TravelBook_V1.5.1_mobile.png'),full_page=True)
        page.evaluate("setTab('itinerary');planView='list';render()")
        assert page.locator('.event').count()==7;assert page.locator('.route-plan,.route-plot,.illustrated-map').count()==0
        assert page.locator('.studio-canvas').count()==0;assert '待補' in page.locator('.plan-leg').first.inner_text()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if OUT and width==390:page.screenshot(path=str(OUT/'TravelBook_V1.5.1_itinerary.png'),full_page=True)
        page.evaluate("setTab('mapstudio');window.confirm=()=>true")
        assert page.locator('.studio-pin').count()==0
        page.route('https://tile.openstreetmap.org/**',lambda route:route.fulfill(status=200,content_type='image/png',body=buf.getvalue()))
        page.locator('[data-action=map-tiles]').click();assert page.locator('.studio-pin').count()==2;assert page.locator('.studio-tile').count()>0
        assert page.locator('.studio-lines path').count()==0
        page.locator('[data-action=map-zoom][data-id="1"]').click();assert page.evaluate('mapViewState.z')>page.evaluate('mapViewModel.baseZ')
        page.evaluate("Object.defineProperty(navigator,'onLine',{configurable:true,value:false});render()")
        assert page.locator('.studio-canvas').count()==0;assert '無網路' in page.locator('.daily-map').inner_text()
        page.evaluate("Object.defineProperty(navigator,'onLine',{configurable:true,value:true});render()")
        page.locator('.studio-canvas').first.evaluate("e=>e.classList.add('tiles-failed')");assert page.locator('.tile-unavailable').is_visible();assert not page.locator('.studio-pin').first.is_visible()
        page.evaluate("setTab('itinerary');planView='list';render()")
        page.evaluate("window.fetch=async()=>({ok:true,json:async()=>({code:'Ok',routes:[{distance:5000,duration:720}],waypoints:[{distance:0},{distance:0}]})})")
        page.locator('[data-action=road-day]').click();page.wait_for_function("state.events[4].roadResult?.distance===5")
        assert '12 分' in page.locator('.planner-toolbar').inner_text();assert not errors,errors
        print(f'PASS: {width}px demo, no offline map, map consent/markers, tile failure, road query')
        context.close()
    browser.close()
