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
window.mapCalls=[];window.maplibregl={Map:class{constructor(opt){this.opt=opt;this.handlers={};this.center={lng:opt.center[0],lat:opt.center[1]};this.zoom=opt.zoom;mapCalls.push(opt.style);this.el=opt.container;this.el.style.background='#e1eee8';this.el.dataset.mock='MapLibre API double';setTimeout(()=>this.handlers.load?.(),30);}on(e,f){this.handlers[e]=f;}addControl(){}addSource(id,data){window.lastMapSource=data;}addLayer(layer){(window.mapLayers||(window.mapLayers=[])).push(layer);}jumpTo(o){this.center={lng:o.center[0],lat:o.center[1]};this.zoom=o.zoom;this.handlers.moveend?.();}fitBounds(b,o){this.jumpTo({center:[(b[0][0]+b[1][0])/2,(b[0][1]+b[1][1])/2],zoom:12})}getCenter(){return this.center}getZoom(){return this.zoom}setZoom(z){this.zoom=z;this.handlers.moveend?.()}easeTo(o){this.jumpTo({...o,zoom:this.zoom})}panBy(){}remove(){this.el.innerHTML='';}},NavigationControl:class{},Marker:class{constructor(o){this.el=o.element}setLngLat(p){this.p=p;return this}addTo(m){this.el.style.position='absolute';this.el.style.left=(20+m.el.children.length*36)+'px';this.el.style.top='40%';m.el.appendChild(this.el);return this}remove(){this.el.remove()}}};"""
order=['core.js','cloud.js','sync.js','cloud-ui.js','planner.js','tools.js','assistant.js','media.js','app.js']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(320,700),(390,844),(430,932),(768,1024),(1280,900)]:
        ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500);page=ctx.new_page();page.set_default_timeout(8000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html,wait_until='domcontentloaded');page.add_script_tag(content=js)
        for f in order:page.add_script_tag(content=(ROOT/f).read_text())
        page.evaluate("if (!hasOpenBook()) { createLocal(C.demoSeed()); setTab('home'); }")
        page.locator('.hero').wait_for();assert page.locator('#help-link').get_attribute('href')=='assets/TravelBook_User_Guide.pdf'
        assert page.evaluate('document.querySelector("#help-link").getBoundingClientRect().right<=innerWidth')
        page.evaluate("setTab('itinerary');day=0;planView='list';render()")
        page.locator('[data-action=plan-view][data-id=flow]').click();page.locator('.flow-stop').first.wait_for()
        assert page.locator('.flow-stop').count()==page.evaluate("C.roadPlan(state.events.filter(e=>e.date===C.days(state)[day])).stops.length")
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        if OUT and width==390:page.screenshot(path=str(OUT/'TravelBook_V2.1.0_flow.png'),full_page=True)
        page.locator('.flow-stop').first.click();page.wait_for_function("tab==='detail'")
        page.evaluate("setTab('itinerary');const rr=state.events.filter(e=>e.date===C.days(state)[day]);Object.assign(rr[0],{lat:'33.5',lng:'126.5'});Object.assign(rr[1],{lat:'33.6',lng:'126.6'});render()")
        page.locator('[data-action=plan-view][data-id=map]').click();page.wait_for_function("window.lastMapSource?.data?.features?.some(x=>x.properties.kind==='order')")
        assert page.evaluate("mapLayers.some(x=>x.id==='tb-order-links'&&x.paint['line-dasharray'])")
        assert page.locator('.map-legend').is_visible();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        page.evaluate("setTab('settings');setTheme('dark');setTab('itinerary')");assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert not errors,errors
        print(f'PASS {width}px: help link, flow order/detail, map layer API double, responsive header and dark mode',flush=True);ctx.close()
    browser.close()
