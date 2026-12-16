"""Actual Chromium UI; deterministic Photon and MapLibre API doubles, not live external service tests."""
import base64, re, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None
html=(ROOT/'index.html').read_text();html=re.sub(r'<link[^>]+>','',html);html=re.sub(r'<script[^>]+></script>','',html)
css=(ROOT/'style.css').read_text()
for name in ['jeju.svg','icon-192.png']:
    mime='image/svg+xml' if name.endswith('.svg') else 'image/png';data='data:'+mime+';base64,'+base64.b64encode((ROOT/'assets'/name).read_bytes()).decode();html=html.replace('assets/'+name,data);css=css.replace('assets/'+name,data)
html=html.replace('</head>','<style>'+css+'</style></head>')
js=r"""for(const name of ['localStorage','sessionStorage']){const m=new Map();Object.defineProperty(window,name,{value:{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}})};window.TRAVELBOOK_CLOUD={};window.confirm=()=>true;
window.photonCalls=[];window.mockFail=false;window.mockDelay=0;window.fetch=async(url)=>{const u=new URL(url);if(u.hostname!=='photon.komoot.io')throw Error('unexpected fetch');photonCalls.push(u.href);if(mockDelay)await new Promise(r=>setTimeout(r,mockDelay));if(mockFail)return {ok:false,status:429};const name=u.searchParams.get('q');return {ok:true,json:async()=>({features:[{type:'Feature',geometry:{type:'Point',coordinates:[126.52,33.51]},properties:{name:name.includes('失效')?'失效結果':'Demo 東門市場',city:'濟州市',country:'韓國',osm_key:'shop',osm_value:'marketplace'}},{type:'Feature',geometry:{type:'Point',coordinates:[126.6,33.4]},properties:{name:'Demo 咖啡廳',city:'濟州市',country:'韓國',osm_key:'amenity',osm_value:'cafe'}}]})}};
window.mapCalls=[];window.maplibregl={Map:class{constructor(opt){this.opt=opt;this.handlers={};this.center={lng:opt.center[0],lat:opt.center[1]};this.zoom=opt.zoom;mapCalls.push(opt.style);this.el=opt.container;this.el.style.background='#e1eee8';this.el.dataset.mock='MapLibre API double';setTimeout(()=>this.handlers.load?.(),30);}on(e,f){this.handlers[e]=f;}addControl(){}addSource(){}addLayer(){}jumpTo(o){this.center={lng:o.center[0],lat:o.center[1]};this.zoom=o.zoom;this.handlers.moveend?.();}fitBounds(b,o){this.jumpTo({center:[(b[0][0]+b[1][0])/2,(b[0][1]+b[1][1])/2],zoom:12})}getCenter(){return this.center}getZoom(){return this.zoom}setZoom(z){this.zoom=z;this.handlers.moveend?.()}easeTo(o){this.jumpTo({...o,zoom:this.zoom})}panBy(){}remove(){this.el.innerHTML='';}},NavigationControl:class{},Marker:class{constructor(o){this.el=o.element}setLngLat(p){this.p=p;return this}addTo(m){this.el.style.position='absolute';this.el.style.left=(20+m.el.children.length*36)+'px';this.el.style.top='40%';m.el.appendChild(this.el);return this}remove(){this.el.remove()}}};"""
order=['core.js','cloud.js','sync.js','cloud-ui.js','planner.js','tools.js','assistant.js','media.js','app.js']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(390,844),(320,700),(1280,900)]:
        context=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500)
        page=context.new_page();page.set_default_timeout(8000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html,wait_until='domcontentloaded');page.add_script_tag(content=js)
        for f in order:page.add_script_tag(content=(ROOT/f).read_text())
        page.evaluate("if (!hasOpenBook()) { createLocal(C.demoSeed()); setTab('home'); }")
        page.locator('.hero').wait_for();assert page.evaluate('state.events.length')==30
        page.evaluate("setTab('itinerary');planView='list';render();openAddPicker('region')")
        page.locator('#add-keyword').fill('東門市場');page.locator('.photon-result').first.wait_for();assert page.locator('.photon-result').count()==2
        assert '濟州市' in page.locator('.photon-result').first.inner_text();assert page.evaluate('photonCalls.length')==1
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if OUT and width==390:page.screenshot(path=str(OUT/'TravelBook_V1.5.2_search.png'))
        page.locator('.photon-result [data-action=addpick-insert]').first.click();page.wait_for_function("state.events.length===31")
        assert page.evaluate("state.events.at(-1).lat==='33.51'&&state.events.at(-1).lng==='126.52'&&state.events.at(-1).category==='購物'&&state.events.at(-1).address.includes('濟州市')")
        page.evaluate("editor('event',state.events.find(x=>x.title==='東門市場').id)")
        assert page.locator('#editor [name=lat]').get_attribute('type')=='hidden';assert page.locator('#editor [name=lng]').get_attribute('type')=='hidden'
        page.locator('#geo-query').fill('동문시장');page.locator('.geo-hit').first.wait_for();page.locator('.geo-hit').first.click();assert page.locator('#geo-status').inner_text().startswith('已定位')
        if OUT and width==390:page.screenshot(path=str(OUT/'TravelBook_V1.5.2_editor.png'))
        page.locator('#editor button[type=submit]').click();page.wait_for_function("state.events.find(x=>x.title==='東門市場').lat==='33.51'&&state.events.find(x=>x.title==='東門市場').lng==='126.52'")
        if width==390:
            page.evaluate("editor('trip');document.querySelector('#geo-query').closest('details').open=true")
            page.locator('#geo-query').fill('濟州市');page.locator('.geo-hit').first.wait_for();page.locator('.geo-hit').first.click()
            assert page.locator('#editor [name=title]').input_value()==page.evaluate('state.trip.title')
            page.locator('#editor button[type=submit]').click();page.wait_for_function("state.trip.lat==='33.51'&&state.trip.lng==='126.52'")
        page.evaluate("setTab('mapstudio');mapTileKey=mapConsentScope();render()")
        page.locator('.tb-map-pin').first.wait_for();assert page.evaluate("mapCalls.at(-1)==='https://tiles.openfreemap.org/styles/liberty'")
        assert page.locator('.studio-canvas').count()==0
        page.evaluate("Object.defineProperty(navigator,'onLine',{configurable:true,value:false});render()")
        assert page.locator('#live-map').count()==0
        page.evaluate("Object.defineProperty(navigator,'onLine',{configurable:true,value:true});setTab('itinerary');openAddPicker('map')")
        page.locator('#live-map').wait_for();page.locator('#add-keyword').fill('測試地點');page.locator('.photon-result').first.wait_for();page.locator('.tb-map-pin').first.wait_for()
        page.locator('.photon-result [data-action=addpick-focus]').first.click();assert page.evaluate('liveMap.getZoom()')==15
        assert page.locator('.photon-result').count()==2
        page.evaluate('mockDelay=900');page.locator('#add-keyword').fill('失效搜尋');page.wait_for_timeout(1050);page.locator('[data-action=addpick-close]').click();page.wait_for_timeout(1300);assert page.locator('.photon-result').count()==0
        page.evaluate("mockDelay=0;mockFail=true;openAddPicker('region')");page.locator('#add-keyword').fill('服務失敗');page.wait_for_function("document.querySelector('#picker-status').textContent.includes('忙碌')")
        assert page.locator('.photon-result').count()==0
        assert not errors,errors
        print(f'PASS: {width}px search debounce, add with coordinates, editor, map API integration, offline, stale search and service failure (mocked external APIs)')
        context.close()
    browser.close()
