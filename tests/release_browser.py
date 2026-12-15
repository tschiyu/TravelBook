"""V1.0 inline Chromium acceptance. Real DOM and canvas, synthetic in-memory storage.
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
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or '/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(390,844),(320,700),(1280,900)]:
        context=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500,accept_downloads=True)
        page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html,wait_until='domcontentloaded');page.add_script_tag(content=js)
        for f in order:page.add_script_tag(content=(ROOT/f).read_text())
        page.locator('.hero').wait_for();assert '107,095' in page.locator('main').inner_text()
        nav='#bottom-nav' if width<500 else '#side-nav'
        if width==390 and OUT:
            OUT.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(OUT/'TravelBook_V1.0_mobile_preview.png'),full_page=True)
        for tab in ['itinerary','expenses','shopping','home']+(['more'] if width<500 else ['settings']):
            page.locator(nav+' [data-tab='+tab+']').click();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,tab)
        if width==390:
            page.locator(nav+' [data-tab=home]').click();page.locator('.hero-change').click();page.locator('#media-input').set_input_files(sample);page.locator('#media-preview').wait_for(state='visible');page.locator('#crop-zoom').fill('1.5');page.locator('#crop-y').fill('75');page.locator('[data-action=media-save]').click();page.locator('.hero-photo').wait_for();page.wait_for_function('document.querySelector(".hero-photo")?.naturalWidth>0')
            page.locator(nav+' [data-tab=shopping]').click();page.locator('[data-action=edit-shop][data-id=""]').click();page.locator('[name=title]').fill('測試伴手禮');page.locator('#editor button[type=submit]').click();page.get_by_text('測試伴手禮',exact=True).wait_for()
            page.locator('[data-action=media-add][data-id$="|photo"]').first.click();page.locator('#media-input').set_input_files(sample);page.locator('#media-preview').wait_for(state='visible');page.locator('#media-label').fill('商品照片');page.locator('[data-action=media-save]').click();page.get_by_text('商品照片',exact=True).wait_for();page.locator('[data-action=media-view]').first.click();page.locator('.media-full-image').wait_for();page.locator('[data-action=media-close]').click()
            page.locator(nav+' [data-tab=expenses]').click();page.locator('[data-action=media-add][data-id$="|receipt"]').first.click();page.locator('#media-input').set_input_files(sample);page.locator('#media-preview').wait_for(state='visible');page.locator('#media-label').fill('發票');page.locator('[data-action=media-save]').click();page.get_by_text('發票',exact=True).wait_for()
            saved=page.evaluate('JSON.parse(localStorage.getItem(TB.KEY))');assert len(saved['media'])==3
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');print('PASS: canvas crop, shopping photo, receipt, preview, synthetic local save')
        assert not errors,errors;print(f'PASS: {width}px UI and navigation');context.close()
    browser.close()
