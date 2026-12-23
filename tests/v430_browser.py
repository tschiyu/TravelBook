"""Browser regression for simple place search. External geocoding is simulated."""
from v400_browser import ROOT, StaticSite
from threading import Thread
from http.server import ThreadingHTTPServer
from pathlib import Path
import os,sys,base64,io
from PIL import Image
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None
if OUT:OUT.mkdir(parents=True,exist_ok=True)

def feature(title,x=126.53,y=33.51,**p):
    return {'type':'Feature','geometry':{'type':'Point','coordinates':[x,y]},'properties':{'name':title,'city':'濟州市','country':'韓國','countrycode':'KR',**p}}

def run(browser,url,w):
    ctx=browser.new_context(viewport={'width':w,'height':844 if w<500 else 900},is_mobile=w<500,has_touch=w<500,locale='zh-TW',service_workers='block')
    calls=[]
    def route(r):
        addr=r.request.url
        if addr.startswith(url):return r.continue_()
        if 'photon.komoot.io/api/' in addr:
            q=parse_qs(urlsplit(addr).query).get('q',[''])[0];calls.append(q)
            if 'Black Pork Street' in q:
                rows=[feature('Random Restaurant',osm_key='amenity',osm_value='restaurant'),feature('Black Pork Street',139.7,35.6,countrycode='JP',country='日本',osm_id=900,osm_type='N')]
            elif '흑돼지거리' in q:
                rows=[feature('흑돼지거리',126.527,33.514,osm_id=222,osm_type='N',**{'name:en':'Black Pork Street','osm_key':'highway','osm_value':'pedestrian'})]
            elif 'Snoopy Garden' in q or '스누피가든' in q:
                rows=[feature('Snoopy Garden',126.77701,33.44201,osm_id=333,osm_type='N',**{'name:ko':'스누피가든'})]
            elif '카페' in q or 'cafe' in q.lower() or '咖啡廳' in q:
                rows=[feature('Cafe A',126.50,33.50,osm_id=100,osm_type='N',osm_key='amenity',osm_value='cafe'),feature('Cafe B',126.50,33.50,osm_id=101,osm_type='N',osm_key='amenity',osm_value='cafe')]
            elif 'Olle Market' in q:
                rows=[feature('Seogwipo Maeil Olle Market',126.56,33.249,osm_id=444,osm_type='N',**{'name:ko':'서귀포매일올레시장','osm_key':'shop','osm_value':'marketplace'})]
            else:rows=[]
            return r.fulfill(json={'features':rows},headers={'access-control-allow-origin':'*'})
        if 'wikipedia.org' in addr:return r.fulfill(json={'query':{'pages':[]}},headers={'access-control-allow-origin':'*'})
        return r.abort()
    ctx.route('**/*',route)
    p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept('地圖座標'))
    p.set_default_timeout(18000);p.goto(url);p.locator('.sample-link').wait_for()
    buf=io.BytesIO();Image.open(ROOT/'assets/icon-192.png').convert('RGB').save(buf,format='JPEG',quality=80)
    data='data:image/jpeg;base64,'+base64.b64encode(buf.getvalue()).decode()
    p.evaluate("""data=>{
      const s=C.newTrip({title:'濟州搜尋驗證',start:'2027-04-28',end:'2027-04-29',country:'韓國'},2);
      const f={id:'fav-snoopy',title:'SNOOPY GARDEN',korean:'스누피가든',address:'濟州特別自治道濟州市',lat:'33.442',lng:'126.777',map:'',note:'家庭旅遊',category:'景點',duration:'90',photo:'',votes:[]};
      s.places=[f,{...f,id:'fav-hotel',title:'尚未定位的旅館',korean:'',address:'',lat:'',lng:'',category:'住宿'}];
      s.media=[{id:'fav-image',type:'place',target:f.id,kind:'photo',src:data,name:'',label:'測試圖片'}];
      if(!createLocal(s))throw Error(document.querySelector('#toast').textContent);setTab('itinerary');smartRoadSet(false);
    }""",data)
    def open_search():
        p.locator('.planner-head [data-action=addpick-open][data-id=region]').click()
        p.locator('#add-keyword').wait_for()
    def close():p.locator('[data-action=addpick-close]').click()
    def shot(name):
        if OUT and w==390:p.screenshot(path=str(OUT/(name+'.png')),animations='disabled')
    open_search()
    ctx.set_offline(True)
    assert 'SNOOPY GARDEN' in p.locator('#picker-results').inner_text()
    assert '未定位' in p.locator('#picker-results').inner_text()
    p.locator('#add-keyword').fill('濟州 史努比')
    p.locator('.photon-result').first.get_by_text('SNOOPY GARDEN',exact=True).wait_for()
    assert len(calls)==0
    shot('v430-local')
    p.locator('.photon-result').first.locator('[data-action=addpick-insert]').click()
    p.wait_for_function("state.events.length===1&&state.events[0].sourcePlace==='fav-snoopy'")
    assert p.evaluate("state.events[0].korean==='스누피가든'&&state.events[0].note==='家庭旅遊'&&state.media.length===1")
    p.locator('.shared-photo-note').wait_for()
    ctx.set_offline(False)
    open_search()
    # English candidate is irrelevant/foreign, Korean fallback gets correct first.
    p.locator('#add-keyword').fill('黑豬肉一條街');p.locator('#add-keyword').press('Enter')
    p.wait_for_function("addHits.some(h=>h.title==='흑돼지거리')")
    top=p.locator('.photon-result').first
    assert '흑돼지거리' in top.inner_text() and 'Black Pork Street' in top.inner_text()
    assert any('Black Pork Street' in x for x in calls) and any('흑돼지거리' in x for x in calls)
    assert '其他國家' in p.locator('#picker-results').inner_text()
    assert 'Random Restaurant' not in p.locator('#picker-results').inner_text()
    shot('v430-online')
    top.locator('[data-action=addpick-insert]').click();p.wait_for_function("state.events.some(e=>e.title==='흑돼지거리'&&e.korean==='흑돼지거리')")
    open_search();p.locator('#add-keyword').fill('西歸浦偶來市場')
    p.wait_for_function("addHits.some(h=>h.title==='Seogwipo Maeil Olle Market')")
    assert any('Seogwipo' in x for x in calls)
    close();open_search()
    # Generic search preserves different businesses at same coordinates.
    p.locator('[data-action=addpick-chip][data-id=咖啡廳]').click()
    p.wait_for_function("addHits.some(h=>h.title==='Cafe A')&&addHits.some(h=>h.title==='Cafe B')")
    assert p.locator('.photon-result').count()>=2
    close();open_search()
    before=len(calls)
    p.locator('#add-keyword').fill('https://maps.app.goo.gl/short');p.locator('[data-action=addpick-keep-link]').wait_for()
    assert len(calls)==before and not p.locator('.photon-result').count()
    p.locator('#add-keyword').fill('https://www.google.com/maps/place/Test+Garden/@33.4,126.5,14z/data=!3d33.4!4d126.5')
    p.locator('.photon-result').first.get_by_text('Test Garden',exact=True).wait_for()
    p.locator('.photon-result').first.locator('[data-action=addpick-insert]').click()
    assert p.evaluate("state.events.some(e=>e.title==='Test Garden'&&e.lat==='33.4'&&e.map.includes('google.com'))")
    assert len(calls)==before
    open_search()
    p.locator('#add-keyword').fill('https://www.google.com/maps/place/Snoopy+Garden/@33.4,126.7,15z')
    p.locator('[data-action=addpick-paste-name]').wait_for()
    assert len(calls)==before
    p.locator('[data-action=addpick-paste-name]').click()
    p.wait_for_function("addHits.some(x=>x.favoriteId==='fav-snoopy')")
    close();open_search()
    # An unlocated favorite can be scheduled but never represented as a map pin.
    p.locator('#add-keyword').fill('未定位的旅館')
    top=p.locator('.photon-result').first;top.wait_for()
    assert '未定位' in top.inner_text() and top.locator('[data-action=addpick-focus]').count()==0
    top.locator('[data-action=addpick-insert]').click();p.wait_for_function("state.events.some(e=>e.sourcePlace==='fav-hotel'&&e.lat==='')")
    # Editor search accepts explicit coordinates with a name; doesn't send URL.
    p.evaluate("editor('event','')")
    p.locator('#geo-query').fill('https://www.google.com/maps/place/Named+Cafe/@33.42,126.51,14z/data=!3d33.42!4d126.51')
    p.locator('#geo-query').press('Enter');p.locator('.geo-hit').first.click()
    assert p.locator('#editor [name=lat]').input_value()=='33.42'
    assert p.locator('#editor [name=title]').input_value()=='Named Cafe'
    assert not errors,errors
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    print('PASS',w,'single-click search, local instant, favorite photos, Korean fallback, region, distinct colocated POIs, map names, short-link safety, unlocated favorite, editor',flush=True)
    ctx.close()

if __name__=='__main__':
    from functools import partial
    with ThreadingHTTPServer(('127.0.0.1',0),partial(StaticSite,directory=str(ROOT))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None)
            for w in (390,320,1280):run(browser,'http://127.0.0.1:%d/'%server.server_port,w)
            browser.close()
        server.shutdown()
