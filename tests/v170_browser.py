"""Actual Chromium UI; deterministic Photon and MapLibre API doubles, not live external service tests."""
import os
import base64, re, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None
html=(ROOT/'index.html').read_text();html=re.sub(r'<link[^>]+>','',html);html=re.sub(r'<script[^>]+></script>','',html)
css=(ROOT/'style.css').read_text()
for name in ['jeju.svg','icon-192.png']:
    mime='image/svg+xml' if name.endswith('.svg') else 'image/png';data='data:'+mime+';base64,'+base64.b64encode((ROOT/'assets'/name).read_bytes()).decode();html=html.replace('assets/'+name,data);css=css.replace('assets/'+name,data)
html=html.replace('</head>','<base href="https://test-app.invalid/"><style>'+css+'</style></head>')
js=r"""for(const name of ['localStorage','sessionStorage']){const m=new Map();Object.defineProperty(window,name,{value:{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}})};window.TRAVELBOOK_CLOUD={url:"https://demo.supabase.co",key:"sb_publishable_demo"};window.confirm=()=>true;
window.photonCalls=[];window.mockFail=false;window.mockDelay=0;window.fetch=async(url)=>{const u=new URL(url);if(u.hostname==='api.frankfurter.dev'){window.fxCalls=(window.fxCalls||0)+1;if(window.fxFail)return {ok:false,status:429};const base=u.searchParams.get('base'),date=u.searchParams.get('date')||'2026-12-14';return {ok:true,json:async()=>[{base,quote:'TWD',rate:base==='JPY'?.22:.023,date}]};}if(u.hostname==='demo.supabase.co'){return {ok:true,json:async()=>u.pathname.includes('/token')?{access_token:'mock-access',refresh_token:'mock-refresh',expires_at:Date.now()/1000+3600,user:{id:'guide-user',email:'demo@example.test'}}:[]};}if(u.hostname==='api.open-meteo.com'&&window.mockWeatherFail)return {ok:false,status:503};if(u.hostname==='api.open-meteo.com')return {ok:true,json:async()=>({current:{temperature_2m:18.3,weather_code:2,is_day:1,time:'2026-12-15T15:00'}})};if(u.hostname==='routing.openstreetmap.de'){window.routeCalls=(window.routeCalls||0)+1;if(window.mockRouteFail)return {ok:false,status:429};const coords=u.pathname.split('/').at(-1).split(';').map(s=>s.split(',').map(Number));return {ok:true,json:async()=>({code:'Ok',routes:[{distance:12300,duration:1380,geometry:{coordinates:coords}}],waypoints:[{distance:0},{distance:0}]})};}if(u.hostname!=='photon.komoot.io')throw Error('unexpected fetch');photonCalls.push(u.href);if(mockDelay)await new Promise(r=>setTimeout(r,mockDelay));if(mockFail)return {ok:false,status:429};const name=u.searchParams.get('q');return {ok:true,json:async()=>({features:[{type:'Feature',geometry:{type:'Point',coordinates:[126.52,33.51]},properties:{name:name.includes('失效')?'失效結果':'Demo 東門市場',city:'濟州市',country:'韓國',osm_key:'shop',osm_value:'marketplace'}},{type:'Feature',geometry:{type:'Point',coordinates:[126.6,33.4]},properties:{name:'Demo 咖啡廳',city:'濟州市',country:'韓國',osm_key:'amenity',osm_value:'cafe'}}]})}};
window.mapCalls=[];window.maplibregl={Map:class{constructor(opt){this.opt=opt;this.handlers={};this.center={lng:opt.center[0],lat:opt.center[1]};this.zoom=opt.zoom;mapCalls.push(opt.style);this.el=opt.container;this.el.style.background='#e1eee8';this.el.dataset.mock='MapLibre API double';setTimeout(()=>this.handlers.load?.(),30);}on(e,f){this.handlers[e]=f;}addControl(){}addSource(id,data){window.lastMapSource=data;}addLayer(layer){(window.mapLayers||(window.mapLayers=[])).push(layer);}jumpTo(o){this.center={lng:o.center[0],lat:o.center[1]};this.zoom=o.zoom;this.handlers.moveend?.();}fitBounds(b,o){this.jumpTo({center:[(b[0][0]+b[1][0])/2,(b[0][1]+b[1][1])/2],zoom:12})}getCenter(){return this.center}getZoom(){return this.zoom}setZoom(z){this.zoom=z;this.handlers.moveend?.()}easeTo(o){this.jumpTo({...o,zoom:this.zoom})}panBy(){}remove(){this.el.innerHTML='';}},NavigationControl:class{},Marker:class{constructor(o){this.el=o.element}setLngLat(p){this.p=p;return this}addTo(m){this.el.style.position='absolute';this.el.style.left=(20+m.el.children.length*36)+'px';this.el.style.top='40%';m.el.appendChild(this.el);return this}remove(){this.el.remove()}}};"""
order=['core.js','cloud.js','sync.js','cloud-ui.js','planner.js','tools.js','assistant.js','media.js','assets/coast.js','atlas.js','poster.js','app.js']

# UI is real; network services are deterministic doubles. Screenshots are for the manual only.
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(390,844),(320,700),(430,932),(768,1024),(1280,900)]:
        ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500)
        ctx.route("https://test-app.invalid/assets/*", lambda route: route.fulfill(path=ROOT/"assets"/Path(route.request.url.split("?")[0]).name))
        page=ctx.new_page();page.set_default_timeout(9000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html,wait_until='domcontentloaded');page.add_script_tag(content=js)
        for f in order:page.add_script_tag(content=(ROOT/f).read_text())
        page.evaluate("if (!hasOpenBook()) { createLocal(C.demoSeed()); setTab('home'); }")
        page.locator('.hero').wait_for();page.add_style_tag(content='#toast{display:none!important}')
        def shot(n):
            if OUT and width==390:
                page.evaluate("window.scrollTo(0,0);document.querySelector('#toast').className='';")
                page.screenshot(path=str(OUT/(n+'.png')),animations='disabled')
        def switch(t): page.evaluate("setTab("+repr(t)+")")
        def editor(t,id=''): page.evaluate("editor("+repr(t)+","+repr(id)+")")
        def close(): page.locator('#dialog .dialog-head button').click()
        def form(name): return page.locator('#editor [name='+name+']')
        def bounds():
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
            assert page.evaluate("Array.from(document.querySelectorAll('#fields input,#fields select,#fields textarea')).filter(x=>x.getBoundingClientRect().width>0).every(x=>x.getBoundingClientRect().right<=document.querySelector('#fields').getBoundingClientRect().right+1)")
        assert page.evaluate('smartRoadEnabled()')
        page.locator('#cover-weather').get_by_text('18°C · 多雲').wait_for();shot('home')
        switch('shopping');shot('shopping');editor('shop');form('title').fill('測試伴手禮');form('date').fill('2027-04-29');form('price').fill('10000');form('qty').fill('2');page.wait_for_function("document.querySelector('#editor [name=rate]').value==='0.023'");assert '460' in page.locator('#fx-total').inner_text();bounds();
        if width==390 and OUT:
            page.locator('.fx-box').scroll_into_view_if_needed();page.screenshot(path=str(OUT/'shop_fx.png'))
        form('currency').select_option('JPY');page.wait_for_function("document.querySelector('#editor [name=rate]').value==='0.22'");assert '4,400' in page.locator('#fx-total').inner_text();form('currency').select_option('TWD');assert form('rate').input_value()=='1';assert '20,000' in page.locator('#fx-total').inner_text();form('currency').select_option('KRW');page.wait_for_function("document.querySelector('#editor [name=rate]').value==='0.023'");page.locator('#editor button[type=submit]').click();page.wait_for_function("state.shopping.some(x=>x.title==='測試伴手禮'&&x.rate===.023&&x.fxSource==='Frankfurter')");assert page.evaluate("C.shopTwd(state.shopping.find(x=>x.title==='測試伴手禮'))===460")
        page.evaluate("editor('shop',state.shopping.find(x=>x.title==='測試伴手禮').id)");assert form('rate').input_value()=='0.023';form('rate').fill('0.024');assert '480' in page.locator('#fx-total').inner_text();page.locator('#editor button[type=submit]').click();page.wait_for_function("state.shopping.find(x=>x.title==='測試伴手禮').fxSource==='manual'")
        # conversion into expense preserves stored estimate as an editable value.
        page.evaluate("document.querySelector('[data-action=shop-expense][data-id='+state.shopping.find(x=>x.title==='測試伴手禮').id+']').click()")
        assert form('rate').input_value()=='0.024';assert form('amount').input_value()=='20000';close()
        # Default enabled without clicking; only two test points to avoid artificial bulk traffic.
        page.evaluate("setTab('itinerary');day=0;planView='list';mutate(n=>{const r=n.events.filter(e=>e.date===C.days(n)[day]);r.forEach(e=>Object.assign(e,{lat:'',lng:'',distance:'',drive:'',travelMode:'drive'}));Object.assign(r[0],{title:'濟州國際機場',lat:'33.5063344',lng:'126.4952613'});Object.assign(r[1],{title:'龍頭岩',lat:'33.5149624',lng:'126.5116869'});})")
        page.wait_for_function("!autoRoadBusy&&C.roadPlan(state.events.filter(e=>e.date===C.days(state)[day])).legs[0].road");assert page.evaluate('routeCalls===1');page.locator('[data-action=road-disable]').click();assert not page.evaluate('smartRoadEnabled()');page.evaluate('render()');assert not page.evaluate('smartRoadEnabled()');
        # V1.7.0: direct actions, shared stars and two-theme responsive layout.
        page.evaluate("mutate(n=>Object.assign(n,C.demoSeed()))")
        page.evaluate("setTab('itinerary');planView='list';render()")
        row=page.locator('[data-event-row]').first;star=row.locator('.favorite-star');assert star.is_visible();assert not row.locator('details').count();assert star.evaluate("e=>e.getBoundingClientRect().right<=e.nextElementSibling.getBoundingClientRect().left+1")
        event_id=row.get_attribute('data-event-row');prev=page.evaluate('state.places.length');assert star.get_attribute('aria-pressed')=='false';star.click();page.wait_for_function(f"C.favoriteFor(state,state.events.find(x=>x.id==='{event_id}'))!==null");assert star.get_attribute('aria-pressed')=='true';assert page.evaluate('state.places.length')==prev+1;star.click();page.wait_for_function(f"!C.favoriteFor(state,state.events.find(x=>x.id==='{event_id}'))");assert page.evaluate('state.places.length')==prev
        for action in ['edit-event','move-up','move-down','delete-event','shop-event','expense-event']:
            assert row.locator('[data-action='+action+']').count()==1;assert row.locator('[data-action='+action+']').is_visible()
        assert row.locator('[data-action=move-up]').is_disabled();assert row.locator('[data-action=move-down]').is_enabled()
        row.locator('[data-action=locphoto-choose]').click();chooser=row.locator('.unified-preview > .loc-photo-chooser');assert chooser.is_visible();assert chooser.locator('[data-action=media-add]').is_visible();assert chooser.evaluate('e=>e.getBoundingClientRect().width>=e.parentElement.getBoundingClientRect().width-1');row.locator('[data-action=locphoto-choose]').click();assert not chooser.count()
        for theme in ['light','dark']:
            page.evaluate("document.documentElement.dataset.theme="+repr(theme));bounds()
            for tab in ['home','itinerary','shopping','expenses','settings','places','ontrip','travel','tasks','tools','assistant','library','mapstudio','more','cloud']:
                switch(tab);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(theme,tab,width)
                if tab=='shopping':
                    prod=page.locator('.dm-product').first;assert not prod.locator('details').count();assert prod.locator('[data-action=edit-shop]').count()==1;assert prod.locator('[data-action=shop-expense]').is_visible();assert prod.locator('[data-action=delete-shop]').is_visible()
            switch('itinerary')
            if OUT and width==390:
                shot('unified_'+theme);style=page.add_style_tag(content='.planner-fab,.planner-head,#bottom-nav,.top{visibility:hidden!important}');page.locator('[data-event-row]').first.screenshot(path=str(OUT/('card_'+theme+'.png')),animations='disabled');style.evaluate('e=>e.remove()');page.evaluate('window.scrollTo(0,0)')
            if OUT and width==1280 and theme=='light':
                page.evaluate("planView='auto';render()");shotpath=OUT/'desktop.png';page.screenshot(path=str(shotpath));page.evaluate("planView='list';render()")
        page.evaluate("document.documentElement.dataset.theme='light';setTab('home')")
        if width==390:
            # Restore current release Demo before documentation screenshots.
            page.evaluate("state=C.demoSeed();render();setTab('itinerary');planView='list';render()");page.add_style_tag(content='#toast{display:none!important}')
            shot('itinerary');page.evaluate("planView='flow';render()");shot('flow');page.evaluate("planView='map';render()");page.wait_for_timeout(150);shot('map');page.evaluate("planView='list';render();fabOpen=true;render()");shot('fab');page.evaluate("fabOpen=false;render()")
            switch('library');shot('library');editor('new-trip');shot('newtrip');page.locator('.new-cover-box').scroll_into_view_if_needed();page.screenshot(path=str(OUT/'cover.png'));close()
            switch('cloud');shot('auth');page.locator('#cloud-reset-form').locator('..').evaluate("el=>el.open=true");shot('reset');page.evaluate("TBCloud.login('demo@example.test','example-password').then(()=>render())");page.wait_for_function("!!TBCloud.user()");shot('account');page.evaluate("TBCloud.clear();render()")
            switch('expenses');shot('expenses');editor('expense','demo-x0');shot('expense_edit');page.locator('#editor [name=method]').evaluate("el=>{const d=el.closest('details');if(d)d.open=true}");page.locator('[data-allocation-slider]').first.scroll_into_view_if_needed();page.screenshot(path=str(OUT/'split.png'));close()
            switch('tasks');shot('prep');switch('assistant');shot('luggage');switch('travel');shot('travel');switch('tools');shot('tools');page.locator('#weather-tool-query').scroll_into_view_if_needed();page.screenshot(path=str(OUT/'weather_city.png'));switch('ontrip');shot('ontrip');switch('settings');shot('settings');page.locator('details').filter(has_text='資料管理').first.evaluate('e=>e.open=true');page.locator('details').filter(has_text='資料管理').first.scroll_into_view_if_needed();page.screenshot(path=str(OUT/'backup.png'));switch('places');shot('places');switch('itinerary');page.evaluate("editor('event','demo-e3')");shot('place_edit');close();switch('shopping');editor('shop','demo-s0');shot('shop_edit');close()
        assert not errors,errors
        print(f'PASS {width}px: shop FX (KRW/JPY/TWD, manual, saved, expense conversion), default auto routing, opt-out, shared star, direct controls and both-theme page layout',flush=True);ctx.close()
    browser.close()
