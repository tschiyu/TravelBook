"""Real browser UI with mock Photon, Nominatim proxy and MapLibre canvas/events.
No real public geocoding or tile requests are made.
"""
from v400_browser import ROOT, StaticSite
from threading import Thread
from http.server import ThreadingHTTPServer
from pathlib import Path
from functools import partial
from urllib.parse import urlsplit,parse_qs
import os,sys
from playwright.sync_api import sync_playwright
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None
if OUT:OUT.mkdir(parents=True,exist_ok=True)
MOCK_MAP=r"""
window.maplibregl={Map:class{
 constructor(o){this.el=o.container;this.center={lng:o.center[0],lat:o.center[1]};this.zoom=o.zoom;this.handlers={};
 this.canvas=document.createElement('div');this.canvas.className='maplibregl-canvas';Object.assign(this.canvas.style,{position:'absolute',inset:'0',background:'linear-gradient(30deg,#d9eada,#e9f0f5)',touchAction:'none'});
 this.canvas.innerHTML='<span style="display:block;padding:10px;color:#315b52;font-size:12px">地圖操作測試（模擬底圖）</span>';this.el.append(this.canvas);
 this.canvas.addEventListener('click',e=>{const c=this.canvas.getBoundingClientRect();this.emit('click',{lngLat:this.unproject([e.clientX-c.left,e.clientY-c.top]),originalEvent:e});});
 setTimeout(()=>this.emit('load',{}),10);}
 on(t,f){(this.handlers[t]??=[]).push(f);return this;}
 emit(t,e){for(const f of this.handlers[t]||[])f(e);}
 getCenter(){return this.center} getZoom(){return this.zoom} getCanvas(){return this.canvas}
 unproject(p){return {lng:121.01+(p[0]-100)*.0001,lat:24.78+(100-p[1])*.0001}}
 jumpTo(o){if(o.center)this.center={lng:o.center[0],lat:o.center[1]};if(o.zoom)this.zoom=o.zoom;this.emit('moveend',{});return this}
 easeTo(o){return this.jumpTo(o)} fitBounds(){return this} addControl(){return this}
 remove(){this.emit('remove',{});this.canvas.remove()} addSource(){} addLayer(){}
 },NavigationControl:class{},Marker:class{
 constructor(o){this.el=o.element} setLngLat(v){this.coords=v;return this} addTo(m){this.el.style.position='absolute';this.el.style.top='46%';this.el.style.left='52%';m.el.append(this.el);return this} remove(){this.el.remove()}
 }};
"""
def run(browser,url,w):
    ctx=browser.new_context(viewport={'width':w,'height':844 if w<500 else 900},is_mobile=w<500,has_touch=w<500,locale='zh-TW',service_workers='block')
    ctx.add_init_script(MOCK_MAP)
    photon=[];backup=[];config=[];enabled=[True]
    def route(r):
        addr=r.request.url;u=urlsplit(addr);q=parse_qs(u.query).get('q',[''])[0]
        if addr.startswith(url) and u.path.endswith('geocoding-config.json'):
            config.append(addr);return r.fulfill(json={'enabled':enabled[0],'endpoint':url+'test-nominatim'})
        if addr.startswith(url) and u.path.endswith('test-nominatim'):
            backup.append(q)
            return r.fulfill(json=[{'lat':'24.781','lon':'121.012','name':q.split(',')[0],'category':'tourism','type':'hotel','osm_type':'way','osm_id':55,'address':{'road':'測試路','house_number':'18','country':'台灣','country_code':'tw'}}])
        if addr.startswith(url):return r.continue_()
        if 'photon.komoot.io' in addr:
            photon.append(q)
            rows=[{'geometry':{'type':'Point','coordinates':[121.01,24.78]},'properties':{'name':'Match Cafe','country':'台灣','countrycode':'TW','osm_type':'N','osm_id':101,'osm_key':'amenity','osm_value':'cafe'}}] if 'Match Cafe' in q else []
            return r.fulfill(json={'features':rows},headers={'Access-Control-Allow-Origin':'*'})
        if 'wikipedia.org' in addr:return r.fulfill(json={'query':{'pages':[]}},headers={'Access-Control-Allow-Origin':'*'})
        return r.abort()
    ctx.route('**/*',route)
    p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept('自訂座標') if d.type=='prompt' else d.accept())
    p.set_default_timeout(17000);p.goto(url);p.locator('.sample-link').wait_for()
    p.evaluate("createLocal(C.newTrip({title:'定位驗證',country:'台灣',start:'2027-04-28',end:'2027-04-29'},2));smartRoadSet(false);setTab('itinerary')")
    def open_search():p.locator('.planner-head [data-action=addpick-open][data-id=region]').click();p.locator('#add-keyword').wait_for()
    def close():p.locator('[data-action=addpick-close]').click()
    def shot(name):
        if OUT and w==390:p.screenshot(path=str(OUT/(name+'.png')),animations='disabled')
    open_search();p.locator('#add-keyword').fill('Missing Road 18')
    # Debounced Photon is allowed; never Nominatim before explicit submit.
    p.wait_for_function("document.querySelector('#picker-status')?.textContent.includes('地址備援')")
    assert len(photon)>0 and not backup and not config
    p.locator('#add-keyword').press('Enter');p.wait_for_function("addHits.some(x=>x.provider==='nominatim')")
    assert len(backup)==1 and len(config)==1
    assert 'Nominatim / OSM' in p.locator('#picker-results').inner_text()
    assert p.locator('#picker-results a[href*="copyright"]').count()==1
    shot('v440-backup')
    p.locator('#add-keyword').press('Enter')
    p.wait_for_function("document.querySelector('#picker-status')?.textContent.includes('快取')")
    assert len(backup)==1
    close();open_search();p.locator('#add-keyword').fill('Match Cafe')
    p.locator('[data-action=addpick-search]').click()
    p.wait_for_function("addHits.some(h=>h.title==='Match Cafe')&&!addBusy")
    assert len(backup)==1
    p.locator('#add-keyword').press('Enter')
    p.wait_for_function("addHits.some(h=>h.provider==='nominatim')&&!addBusy")
    assert len(backup)==2
    close();open_search()
    enabled[0]=False
    p.locator('#add-keyword').fill('No Backup Config');p.locator('#add-keyword').press('Enter')
    p.wait_for_function("document.querySelector('#picker-status')?.textContent.includes('尚未設定')")
    assert len(backup)==2
    close();open_search()
    n=(len(photon),len(backup),len(config))
    p.locator('#add-keyword').fill('https://www.google.com/maps/place/Test+Entrance/@24.78,121.01,17z')
    p.locator('#add-keyword').press('Enter');p.wait_for_function("liveMapReady&&addMode==='map'")
    assert p.evaluate("addHits[0].camera&&liveMap.getCenter().lat===24.78")
    assert n==(len(photon),len(backup),len(config))
    assert '地圖中心' in p.locator('#picker-status').inner_text()
    p.locator('.photon-result [data-action=addpick-insert]').first.click()
    p.wait_for_function("state.events.some(e=>e.title==='Test Entrance'&&e.lat==='24.78')")
    open_search()
    p.locator('#add-keyword').fill('24.781,121.012');p.locator('#add-keyword').press('Enter')
    p.wait_for_function("liveMapReady&&addMode==='map'&&addHits[0].lat==='24.781'")
    assert n==(len(photon),len(backup),len(config))
    assert p.locator('#live-map .tb-map-pin').count()==1
    # A blank-map tap/click adds an editable draft, never reverse-geocodes.
    p.locator('#live-map .maplibregl-canvas').click(position={'x':90,'y':90})
    p.locator('#map-pin-name').wait_for();p.locator('#map-pin-name').fill('民宿停車場入口')
    assert p.locator('.tb-custom-pin').count()==1
    p.locator('.custom-map-card').scroll_into_view_if_needed();shot('v440-pin')
    draft=p.evaluate("({lat:mapCustomDraft.lat,lng:mapCustomDraft.lng})")
    p.locator('[data-action=addpick-custom-save]').click()
    p.wait_for_function("state.events.some(e=>e.title==='民宿停車場入口')")
    saved=p.evaluate("state.events.find(e=>e.title==='民宿停車場入口')")
    assert saved['lat']==draft['lat'] and saved['lng']==draft['lng'];assert n==(len(photon),len(backup),len(config))
    open_search();p.locator('.add-tabs [data-id=map]').click();p.wait_for_function("liveMapReady")
    # Simulate mobile PointerEvents for hold, movement cancellation and click suppression.
    p.evaluate("""()=>{const c=liveMap.getCanvas(),r=c.getBoundingClientRect();window.holdPoint={x:r.left+80,y:r.top+80};window.touch=(t,x,y)=>c.dispatchEvent(new PointerEvent(t,{pointerId:9,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,bubbles:true}));touch('pointerdown',holdPoint.x,holdPoint.y);touch('pointermove',holdPoint.x+25,holdPoint.y);}""")
    p.wait_for_timeout(750);assert p.locator('#map-pin-name').count()==0
    p.evaluate("touch('pointerup',holdPoint.x+25,holdPoint.y);touch('pointerdown',holdPoint.x,holdPoint.y)")
    p.locator('#map-pin-name').wait_for();p.evaluate("touch('pointerup',holdPoint.x,holdPoint.y)")
    p.locator('#map-pin-name').fill('長按測試')
    p.locator('[data-action=addpick-custom-cancel]').click();assert p.locator('.tb-custom-pin').count()==0
    assert n==(len(photon),len(backup),len(config))
    assert not errors,errors
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    print('PASS',w,'manual-only fallback + cache + Enter + hits + disabled config + local URL pin + custom click/hold/pan/cancel',flush=True)
    ctx.close()
if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(StaticSite,directory=str(ROOT))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None)
            for w in (390,320,1280):run(b,'http://127.0.0.1:%d/'%server.server_port,w)
            b.close()
        server.shutdown()
