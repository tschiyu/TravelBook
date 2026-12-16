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
window.photonCalls=[];window.mockFail=false;window.mockDelay=0;window.fetch=async(url)=>{const u=new URL(url);if(u.hostname==='api.open-meteo.com'&&window.mockWeatherFail)return {ok:false,status:503};if(u.hostname==='api.open-meteo.com')return {ok:true,json:async()=>({current:{temperature_2m:18.3,weather_code:2,is_day:1,time:'2026-12-15T15:00'}})};if(u.hostname==='routing.openstreetmap.de'){window.routeCalls=(window.routeCalls||0)+1;if(window.mockRouteFail)return {ok:false,status:429};const coords=u.pathname.split('/').at(-1).split(';').map(s=>s.split(',').map(Number));return {ok:true,json:async()=>({code:'Ok',routes:[{distance:12300,duration:1380,geometry:{coordinates:coords}}],waypoints:[{distance:0},{distance:0}]})};}if(u.hostname!=='photon.komoot.io')throw Error('unexpected fetch');photonCalls.push(u.href);if(mockDelay)await new Promise(r=>setTimeout(r,mockDelay));if(mockFail)return {ok:false,status:429};const name=u.searchParams.get('q');return {ok:true,json:async()=>({features:[{type:'Feature',geometry:{type:'Point',coordinates:[126.52,33.51]},properties:{name:name.includes('失效')?'失效結果':'Demo 東門市場',city:'濟州市',country:'韓國',osm_key:'shop',osm_value:'marketplace'}},{type:'Feature',geometry:{type:'Point',coordinates:[126.6,33.4]},properties:{name:'Demo 咖啡廳',city:'濟州市',country:'韓國',osm_key:'amenity',osm_value:'cafe'}}]})}};
window.mapCalls=[];window.maplibregl={Map:class{constructor(opt){this.opt=opt;this.handlers={};this.center={lng:opt.center[0],lat:opt.center[1]};this.zoom=opt.zoom;mapCalls.push(opt.style);this.el=opt.container;this.el.style.background='#e1eee8';this.el.dataset.mock='MapLibre API double';setTimeout(()=>this.handlers.load?.(),30);}on(e,f){this.handlers[e]=f;}addControl(){}addSource(id,data){window.lastMapSource=data;}addLayer(layer){(window.mapLayers||(window.mapLayers=[])).push(layer);}jumpTo(o){this.center={lng:o.center[0],lat:o.center[1]};this.zoom=o.zoom;this.handlers.moveend?.();}fitBounds(b,o){this.jumpTo({center:[(b[0][0]+b[1][0])/2,(b[0][1]+b[1][1])/2],zoom:12})}getCenter(){return this.center}getZoom(){return this.zoom}setZoom(z){this.zoom=z;this.handlers.moveend?.()}easeTo(o){this.jumpTo({...o,zoom:this.zoom})}panBy(){}remove(){this.el.innerHTML='';}},NavigationControl:class{},Marker:class{constructor(o){this.el=o.element}setLngLat(p){this.p=p;return this}addTo(m){this.el.style.position='absolute';this.el.style.left=(20+m.el.children.length*36)+'px';this.el.style.top='40%';m.el.appendChild(this.el);return this}remove(){this.el.remove()}}};"""
order=['core.js','cloud.js','sync.js','cloud-ui.js','planner.js','tools.js','assistant.js','media.js','app.js']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(320,700),(390,844),(430,932),(768,1024),(1280,900)]:
        ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500);page=ctx.new_page();page.set_default_timeout(10000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html,wait_until='domcontentloaded');page.add_script_tag(content=js)
        for f in order:page.add_script_tag(content=(ROOT/f).read_text())
        page.evaluate("if (!hasOpenBook()) { createLocal(C.demoSeed()); setTab('home'); }")
        page.locator('.hero').wait_for();page.evaluate("mutate(n=>Object.assign(n.trip,{lat:'33.50972',lng:'126.52194',weatherName:'濟州市'}))")
        page.locator('#cover-weather').get_by_text('18°C · 多雲').wait_for();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        if OUT and width==390:page.screenshot(path=str(OUT/'TravelBook_V2.1.0_weather_cover.png'))
        page.evaluate("setTab('itinerary');day=0;planView='list';mutate(n=>{const r=n.events.filter(e=>e.date===C.days(n)[day]);r.forEach(e=>Object.assign(e,{lat:'',lng:'',distance:'',drive:'',travelMode:'drive'}));Object.assign(r[0],{title:'濟州國際機場',lat:'33.5104',lng:'126.4913',category:'交通'});Object.assign(r[1],{title:'梨湖紅白馬燈塔',lat:'33.498',lng:'126.447',category:'景點'});})")
        page.wait_for_function("!autoRoadBusy && C.roadPlan(state.events.filter(e=>e.date===C.days(state)[day])).legs[0].distance===12.3")
        assert page.evaluate('smartRoadEnabled()&&routeCalls===1')
        page.evaluate("mutate(n=>{const r=n.events.filter(e=>e.date===C.days(n)[day]);Object.assign(r[1],{lat:'33.61',lng:'126.61'})})")
        page.wait_for_function("routeCalls===2&&!autoRoadBusy&&C.roadPlan(state.events.filter(e=>e.date===C.days(state)[day])).legs[0].road")
        page.locator('[data-action=plan-view][data-id=flow]').click();page.locator('.flow-stop').first.wait_for();assert '12.3 km' in page.locator('.daily-flow').inner_text();assert '23 分' in page.locator('.daily-flow').inner_text()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        if OUT and width==390:
            page.add_style_tag(content='#toast{display:none!important}');page.screenshot(path=str(OUT/'TravelBook_V2.1.0_flow.png'))
            page.add_style_tag(content='#bottom-nav,.planner-fab,.top,.planner-head{visibility:hidden!important}');page.locator('.daily-flow').screenshot(path=str(OUT/'TravelBook_V2.1.0_flow_detail.png'));page.add_style_tag(content='#bottom-nav,.planner-fab,.top,.planner-head{visibility:visible!important}')
        page.locator('[data-action=plan-view][data-id=map]').click();page.wait_for_function("window.lastMapSource?.data?.features?.some(x=>x.properties.kind==='road')")
        page.locator('[data-action=road-disable]').click();assert not page.evaluate('smartRoadEnabled()')
        page.evaluate("setTab('home');setTheme('dark')");assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');assert '18°C' in page.locator('#cover-weather').inner_text()
        if width==390:
            # Verify disabled auto doesn't trigger after edits; failure backs off, old result is not displayed.
            page.evaluate("setTab('itinerary');mutate(n=>{const r=n.events.filter(e=>e.date===C.days(n)[day]);Object.assign(r[1],{lat:'33.499',lng:'126.448'})})")
            page.wait_for_timeout(1800);assert page.evaluate('routeCalls===2')
            page.evaluate('window.mockRouteFail=true');page.locator('[data-action=road-day]').click();page.wait_for_function('routeCalls===3&&!autoRoadBusy');assert page.evaluate("!C.roadPlan(state.events.filter(e=>e.date===C.days(state)[day])).legs[0].road")
            page.evaluate('render()');page.wait_for_timeout(1800);assert page.evaluate('routeCalls===3')
            page.evaluate("window.mockRouteFail=false;setTab('home');window.mockWeatherFail=true;mutate(n=>Object.assign(n.trip,{lat:'37.5665',lng:'126.9780',weatherName:'首爾'}))")
            page.wait_for_function("document.querySelector('#cover-weather').textContent.includes('天氣暫無資料')");assert '18°C' not in page.locator('#cover-weather').inner_text();print('PASS: route failure cooldown, stale route removed, disable and weather failure isolation',flush=True)
        assert not errors,errors
        print(f'PASS {width}px: current weather, auto route, changed coordinates, flow, map, disable, dark mode',flush=True);ctx.close()
    browser.close()
