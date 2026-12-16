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
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or '/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(390,844),(320,700),(1280,900)]:
        context=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500,accept_downloads=True)
        page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html,wait_until='domcontentloaded');page.add_script_tag(content=js)
        for f in order:page.add_script_tag(content=(ROOT/f).read_text())
        page.evaluate("if (!hasOpenBook()) { createLocal(C.demoSeed()); setTab('home'); }")
        page.locator('.hero').wait_for();assert '105,840' in page.locator('main').inner_text();assert page.evaluate('state.events.length')==30;page.evaluate('commit(C.seed())');page.route('https://tile.openstreetmap.org/**',lambda route:route.fulfill(status=200,content_type='image/png',body=buf.getvalue()))
        page.locator('#trip-switch').click();page.get_by_role('heading',name='我的旅程',exact=True).wait_for()
        page.locator('[data-action=trip-template][data-id=japan]').click();assert page.locator('#editor [name=currency]').input_value()=='JPY'
        assert page.locator('#editor [name=country]').input_value()=='日本'
        page.locator('#editor [data-action=close]').first.click()
        if width==390 and OUT: page.screenshot(path=str(OUT/'TravelBook_1.5.1_library.png'))
        page.evaluate("window._originalTrip=C.clone(state);window.confirm=()=>true")
        page.locator('[data-action=trip-template][data-id=weekend]').click()
        page.locator('#editor button[type=submit]').click();page.locator('.hero').wait_for()
        assert page.evaluate("state.trip.currency==='TWD'&&state.tasks.length===3&&C.days(state).length===2&&state.expenses.length===0")
        page.evaluate("commit(window._originalTrip)")
        print(f'PASS: {width}px trip library, template form and creation')
        page.evaluate("setTab('mapstudio');mutate(n=>{n.events[0].lat='24.25';n.events[0].lng='120.60';n.events[1].lat='24.26';n.events[1].lng='120.61'})")
        page.evaluate('window.confirm=()=>true');page.locator('[data-action=map-tiles]').click();page.locator('[data-action=map-zoom][data-id="1"]').click();assert page.evaluate('mapViewState.z')>page.evaluate('mapViewModel.baseZ')
        page.locator('[data-action=map-pan][data-id=right]').click();assert page.evaluate('mapViewState.cx')>0
        page.locator('[data-action=map-fit]').click();assert page.evaluate('mapViewState') is None
        box=page.locator('.studio-canvas').bounding_box();page.mouse.move(box['x']+10,box['y']+10);page.mouse.down();page.mouse.move(box['x']+70,box['y']+45);page.mouse.up();assert page.evaluate('mapViewState') is not None
        page.locator('[data-action=map-fit]').click()
        page.evaluate("window.confirm=()=>true;window._wikiFetch=window.fetch;window.fetch=async()=>({ok:true,json:async()=>({query:{search:[{pageid:12,title:'測試百科景點'}]}})})")
        page.locator('#map-query').fill('機場');page.locator('[data-action=map-wiki]').click();page.get_by_text('測試百科景點',exact=False).wait_for();page.evaluate('()=>{window.fetch=window._wikiFetch}')
        if width==390 and OUT: page.screenshot(path=str(OUT/'TravelBook_1.5.1_map.png'))
        page.evaluate("mutate(n=>{for(const e of n.events.slice(0,2)){e.lat='';e.lng=''}})")
        print(f'PASS: {width}px map zoom, pan, drag, reset and mocked wiki search')
        page.evaluate("setTab('itinerary')");page.locator('.event [data-action=detail-open]').first.click();page.locator('.place-detail').first.wait_for()
        assert page.locator('.place-detail [data-action=dm-open]').count()==1
        if width==390 and OUT: page.screenshot(path=str(OUT/'TravelBook_1.5.1_detail.png'))
        print(f'PASS: {width}px place detail page')
        page.evaluate("setTab('ontrip')");initial_title=page.locator('.travel-focus h2').inner_text()
        page.locator('.travel-focus [data-action=travel-done]').click();assert page.locator('.travel-focus h2').inner_text()!=initial_title
        assert page.evaluate('travelDone.size')==1
        page.locator('.travel-focus [data-action=travel-expense]').click();assert page.locator('#editor [name=date]').input_value()==page.evaluate('travelFocusDate');page.locator('#editor [data-action=close]').first.click()
        page.locator('[data-action=travel-reset]').click();assert page.evaluate('travelDone.size')==0
        if width==390 and OUT:
            page.evaluate('window.scrollTo(0,0)');page.screenshot(path=str(OUT/'TravelBook_1.5.1_ontrip.png'))
        print(f'PASS: {width}px travel mode next stop and quick expense')
        page.evaluate("setTab('home');document.querySelector('#toast').style.display='none'")
        page.locator('#quick-top').click();assert page.locator('.quick-sheet').is_visible()
        if width==390 and OUT:page.screenshot(path=str(OUT/'TravelBook_V1.5.1_quick.png'))
        page.locator('.quick-sheet [data-action=edit-expense]').click();assert page.locator('#dialog').is_visible() and not page.locator('#quick-panel').count()
        page.locator('#editor [data-action=close]').first.click()
        page.evaluate("setTab('more')");assert page.locator('.menu-row').count()==10
        page.locator('.menu-row[data-tab=settings]').click();assert page.locator('.setting-group').count()==3
        page.locator('.setting-group').last.locator('summary').click();assert page.locator('[data-action=update]').is_visible()
        page.evaluate("setTab('expenses')");assert not page.locator('[data-action=settlement-csv]').is_visible()
        if width==390 and OUT:page.screenshot(path=str(OUT/'TravelBook_V1.5.1_expenses.png'))
        page.locator('.finance-fold').first.locator('summary').click();assert page.locator('[data-action=settlement-csv]').is_visible()
        page.evaluate("setTab('home');document.querySelector('#toast').style.display='none'")
        print(f'PASS: {width}px redesigned quick sheet, grouped settings and finance disclosures')
        nav='#bottom-nav' if width<500 else '#side-nav'
        if width==390 and OUT:
            OUT.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(OUT/'TravelBook_V1.5.1_mobile_preview.png'),full_page=True)
        for tab in ['itinerary','expenses','shopping','home']+(['more'] if width<500 else ['settings']):
            page.locator(nav+' [data-tab='+tab+']').click();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,tab)
            if tab=='itinerary':
                first=page.locator('.event').first
                height0=first.bounding_box()['height']; photo=first.locator('.loc-photo').bounding_box()['height']; assert height0<500 and photo<300,(width,height0,photo)
                print(f'PASS: {width}px first itinerary card={height0:.0f}px, photo={photo:.0f}px')
                if OUT: page.evaluate("document.querySelector('#toast').style.display='none'");page.screenshot(path=str(OUT/('TravelBook_V1.5.1_desktop_planner.png' if width==1280 else f'TravelBook_V1.5.1_itinerary_{width}.png')))
        # Trip-first workspace and one-step add (same actual state/validation/commit path).
        page.evaluate("setTab('itinerary')")
        page.locator('[data-action=plan-view][data-id=map]').click();assert page.locator('.plan-map').is_visible() and not page.locator('.plan-list').is_visible()
        page.evaluate("editor('event',state.events[0].id);document.querySelector('#editor [name=lat]').closest('details').open=true");assert page.locator('#editor [name=lat]').is_visible();page.locator('#editor [data-action=close]').first.click()
        page.locator('[data-action=plan-view][data-id=list]').click();assert page.locator('.plan-list').is_visible() and not page.locator('.plan-map').is_visible()
        page.locator('.planner-head [data-action=plan-add]').click();page.locator('#plan-query').fill('一鍵加入測試')
        page.locator('[data-action=plan-create]').click();page.get_by_role('heading',name='一鍵加入測試',exact=True).wait_for();assert not page.locator('#dialog').is_visible()
        assert page.evaluate("state.events.filter(e=>e.title==='一鍵加入測試').length") == 1
        page.locator('.planner-head [data-action=plan-add]').click();page.locator('#plan-query').fill('一鍵加入測試');page.locator('[data-action=plan-create]').click();assert page.evaluate("state.events.filter(e=>e.title==='一鍵加入測試').length") == 1
        page.evaluate("mutate(n=>n.events=n.events.filter(e=>e.title!=='一鍵加入測試'))")
        page.evaluate("mutate(n=>n.places.push({id:'quick-test',title:'收藏景點測試',korean:'',address:'測試地址',map:'',lat:'',lng:'',note:'備註',category:'景點',duration:'30',photo:'',votes:[]}))")
        page.locator('#plan-query').fill('收藏景點');page.locator('[data-action=plan-insert][data-id=quick-test]').click();page.get_by_role('heading',name='收藏景點測試',exact=True).wait_for();assert page.evaluate("state.events.some(e=>e.sourcePlace==='quick-test'&&e.address==='測試地址'&&e.duration==='30')")
        page.evaluate("mutate(n=>{n.events=n.events.filter(e=>e.sourcePlace!=='quick-test');n.places=n.places.filter(e=>e.id!=='quick-test')})")
        print(f'PASS: {width}px itinerary/map switch, one-step name and favorite insertion, duplicate protection')
        # V1.5.1: floating picker, public search, confirmed insertion, deletion and batch route.
        page.evaluate("setTab('itinerary');window.confirm=()=>true;window._realFetch=window.fetch;window.fetch=async()=>({ok:true,json:async()=>({query:{pages:{'123':{pageid:123,title:'區域測試景點',coordinates:[{lat:33.51,lon:126.52,primary:''}]}}}})})")
        page.locator('[data-action=fab-toggle]').click();assert page.locator('.fab-menu').is_visible()
        if width==390 and OUT:page.screenshot(path=str(OUT/'TravelBook_V1.5.1_fab.png'))
        page.locator('.fab-menu [data-id=region]').click();page.locator('#add-area').fill('濟州');page.locator('#add-keyword').fill('測試');page.locator('[data-action=addpick-search][data-id=region]').click();page.locator('[data-action=addpick-insert]').first.wait_for()
        if width==390 and OUT:page.screenshot(path=str(OUT/'TravelBook_V1.5.1_region.png'))
        page.locator('[data-action=addpick-focus]').first.click();page.locator('.picker-map .studio-canvas').wait_for();page.locator('.picker-map [data-action=map-zoom][data-id="1"]').click();assert page.evaluate('mapViewState.z')>page.evaluate('mapViewModel.baseZ')
        if width==390 and OUT:page.screenshot(path=str(OUT/'TravelBook_V1.5.1_map_picker.png'))
        page.locator('[data-action=addpick-insert]').first.click();page.get_by_role('heading',name='區域測試景點',exact=True).wait_for();assert page.evaluate("state.events.some(e=>e.title==='區域測試景點'&&e.lat==='33.51')")
        page.locator('article').filter(has=page.get_by_role('heading',name='區域測試景點',exact=True)).locator('.event-delete').click();assert page.get_by_role('heading',name='區域測試景點',exact=True).count()==0
        page.evaluate("window._routeOriginal=C.clone(state);mutate(n=>{Object.assign(n.events[0],{lat:'33.5',lng:'126.5'});Object.assign(n.events[1],{lat:'33.51',lng:'126.51'});});routeLast=0;window.fetch=async()=>({ok:true,json:async()=>({code:'Ok',routes:[{distance:2100,duration:360}],waypoints:[{distance:0},{distance:0}]})})")
        page.locator('[data-action=road-day]').click();page.wait_for_function("state.events[1].roadResult?.distance===2.1");assert page.evaluate("C.roadPlan(state.events.filter(e=>e.date===C.days(state)[day])).legs[0].time===6")
        if width==390 and OUT:page.screenshot(path=str(OUT/'TravelBook_V1.5.1_routes.png'))
        page.evaluate("async()=>{await commit(window._routeOriginal);window.fetch=window._realFetch}")
        print(f'PASS: {width}px floating picker, region result, map zoom, add/delete and mocked batch route')

        # Compact editor: actual DOM, retained optional values, native validation opens closed group.
        page.evaluate("setTab('itinerary')")
        page.locator('.planner-head [data-action=plan-add]').click();page.locator('#plan-query').fill('簡易新增測試');page.locator('[data-action=plan-custom]').click();assert page.locator('#editor [name=title]').input_value()=='簡易新增測試'
        assert page.locator('#editor [name=title]').is_visible()
        assert page.locator('#editor [name=lat]').count()==1 and not page.locator('#editor [name=lat]').is_visible()
        assert page.locator('#editor .form-section[open]').count()==0
        assert page.evaluate("(()=>{const b=document.querySelector('#editor button[type=submit]').getBoundingClientRect();return b.bottom<=innerHeight&&b.top>=0})()")
        if width==390 and OUT: page.screenshot(path=str(OUT/'TravelBook_V1.5.1_editor_preview.png'))
        page.locator('#editor [name=title]').fill('簡易新增測試')
        page.locator('#editor button[type=submit]').click();page.get_by_role('heading',name='簡易新增測試',exact=True).wait_for()
        event_id=page.evaluate("state.events.find(e=>e.title==='簡易新增測試').id")
        page.evaluate("id=>mutate(n=>Object.assign(n.events.find(e=>e.id===id),{address:'保留地址',lat:'24',lng:'120',duration:'30',dmUrl:'https://example.com/menu'}))",event_id)
        page.locator('article [data-action=edit-event][data-id="'+event_id+'"]').click()
        page.locator('#editor [name=title]').fill('簡易編輯測試')
        page.locator('#editor button[type=submit]').click();page.get_by_role('heading',name='簡易編輯測試',exact=True).wait_for()
        assert page.evaluate("id=>{const e=state.events.find(e=>e.id===id);return e.address==='保留地址'&&e.lat==='24'&&e.duration==='30'&&e.dmUrl==='https://example.com/menu'}",event_id)
        page.locator('article [data-action=edit-event][data-id="'+event_id+'"]').click()
        page.get_by_text('地址與地圖定位',exact=True).click()
        page.locator('#editor [name=map]').fill('invalid-url')
        page.get_by_text('地址與地圖定位',exact=True).click()
        page.locator('#editor button[type=submit]').click()
        assert page.locator('#editor [name=map]').is_visible() and page.locator('#dialog').is_visible()
        page.locator('#editor [data-action=close]').first.click()
        page.evaluate('id=>mutate(n=>C.removeEvent(n,id))',event_id)
        page.evaluate("setTab('expenses');editor('expense','',{currency:'TWD',amount:800})")
        assert page.locator('#allocation-summary').inner_text()=='8 位分攤 · 均分'
        assert not page.locator('#editor [name=split]').first.is_visible()
        page.locator('#editor [name=title]').fill('簡易記帳測試');page.locator('#editor button[type=submit]').click()
        page.get_by_text('簡易記帳測試',exact=True).wait_for()
        assert page.evaluate("state.expenses.find(e=>e.title==='簡易記帳測試').split.length")==8
        page.evaluate("mutate(n=>n.expenses=n.expenses.filter(e=>e.title!=='簡易記帳測試'))")
        page.evaluate("setTab('settings')")
        assert page.locator('[data-action=edit-trip]').is_visible() and not page.locator('[data-action=delete-member]').first.is_visible()
        if width==390 and OUT: page.evaluate("document.querySelector('#toast').style.display='none'");page.screenshot(path=str(OUT/'TravelBook_V1.5.1_settings_preview.png'))
        print(f'PASS: {width}px compact editor, hidden values retained, native validation opens section, expense defaults and settings')
        if width==390:
            page.locator(nav+' [data-tab=home]').click();page.locator('.hero-change').click();page.locator('#media-input').set_input_files(sample);page.locator('#media-preview').wait_for(state='visible');page.locator('#crop-fit[aria-pressed=true]').wait_for();page.locator('#crop-fill').click();page.locator('#crop-zoom').fill('1.5');page.locator('#crop-y').fill('75');page.locator('[data-action=media-save]').click();page.locator('.hero-photo').wait_for();page.wait_for_function('document.querySelector(".hero-photo")?.naturalWidth>0')
            page.locator(nav+' [data-tab=shopping]').click();page.locator('[data-action=edit-shop][data-id=""]').click();page.locator('[name=title]').fill('測試伴手禮');page.locator('#editor button[type=submit]').click();page.get_by_text('測試伴手禮',exact=True).wait_for()
            page.locator('[data-action=media-add][data-id$="|photo"]:visible').first.click();page.locator('#media-input').set_input_files(sample);page.locator('#media-preview').wait_for(state='visible');page.locator('#media-label').fill('商品照片');page.locator('[data-action=media-save]').click();page.locator('.dm-cover img').first.wait_for();page.locator('.dm-cover[data-action=media-view]').first.click();page.locator('.media-full-image').wait_for();page.locator('[data-action=media-close]').click()
            page.locator(nav+' [data-tab=expenses]').click();page.locator('[data-action=media-add][data-id$="|receipt"]').first.click();page.locator('#media-input').set_input_files(sample);page.locator('#media-preview').wait_for(state='visible');page.locator('#media-label').fill('發票');page.locator('[data-action=media-save]').click();page.get_by_text('發票',exact=True).wait_for()
            saved=page.evaluate('JSON.parse(localStorage.getItem(TB.KEY))');assert len(saved['media'])==3
            # Deliberately artificial coordinates for isolated tests, not real trip data.
            page.evaluate("mutate(n=>{Object.assign(n.events[0],{lat:'0',lng:'0'});Object.assign(n.events[1],{lat:'0',lng:'0.1',travelMode:'drive'});Object.assign(n.events[2],{distance:'2.5',drive:'8',travelMode:'walk'})})")
            page.locator(nav+' [data-tab=itinerary]').click();page.locator('[data-action=plan-view][data-id=map]').click();page.locator('.daily-map').first.wait_for();assert '2.5 km' in page.locator('.planner-toolbar').inner_text();assert '8 分' in page.locator('.planner-toolbar').inner_text();assert page.locator('.route-plot svg').count()==0;assert page.locator('.illustrated-map').count()==0
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            page.locator('header.top [data-tab=settings]').click();page.get_by_text('8 位使用中 · 管理成員',exact=True).click();page.locator('[data-action=delete-member][data-id=m8]').click();page.locator('[name=strategy]').select_option('pending');page.locator('[name=confirmation]').fill('DELETE');page.locator('#editor button[type=submit]').click();page.wait_for_function('state.members.length===7');assert page.evaluate('C.summary(state).total')==107095
            booklet=page.evaluate('bookletHTML(state)');book=context.new_page();book.set_content(booklet,wait_until='domcontentloaded');assert book.locator('.day').count()==5;assert book.locator('.illustrated-map').count()==0;assert book.locator('.day').first.locator('.leg').count()==5;assert book.evaluate('document.documentElement.scrollWidth <= innerWidth');book.emulate_media(media='print');assert book.locator('.day').first.evaluate("e=>getComputedStyle(e).breakBefore")=='page';book.close();print('PASS: manual transport display, member deletion form, 5-day offline booklet DOM and print stylesheet')

            page.evaluate("mapTileKey=mapConsentScope();setTab('mapstudio')");assert page.locator('.studio-pin').count()==2;page.locator('.studio-pin').first.click();assert page.locator('.notice').count()>0;assert page.locator('.studio-tile').count()>0;page.locator('[data-action=map-tiles]').click();assert page.locator('.studio-tile').count()==0
            page.locator('#map-query').fill('梨湖');page.locator('[data-action=map-search]').click();assert '梨湖' in page.locator('#main').inner_text();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            page.evaluate("window.confirm=()=>true; window.fetch=async()=>({ok:true,json:async()=>({code:'Ok',routes:[{distance:12345,duration:900,geometry:{coordinates:[[0,0],[0.1,0]]}}],waypoints:[{distance:0},{distance:0}]})})")
            page.evaluate("setTab('itinerary');planView='list';render();routeLast=0");page.locator('[data-action=road-day]').click();page.wait_for_function("state.events[1].roadResult?.source==='OSRM'");assert '道路約 12.3 km' in page.locator('.plan-leg').first.inner_text()
            page.evaluate("setTab('tools')");page.locator('#book-theme').select_option('photo');assert page.locator('#book-photos').count()==1
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');print('PASS: map studio search/pin, mocked road request, booklet options')
            # Location catalog, age filter and mocked official Places photo display.
            page.evaluate("setTab('itinerary')");page.locator('[data-action=plan-view][data-id=list]').click()
            page.locator('[data-action=dm-open]').first.click();page.get_by_text('購物 DM',exact=False).first.wait_for();page.locator('[data-action=dm-add]').click();page.locator('[name=title]').fill('長輩茶點');page.locator('[name=audience]').select_option('長輩');page.locator('#editor button[type=submit]').click();page.get_by_text('長輩茶點',exact=True).wait_for();page.locator('#dm-audience').select_option('兒童');assert page.get_by_text('長輩茶點',exact=True).count()==0;page.locator('#dm-audience').select_option('長輩');assert page.get_by_text('長輩茶點',exact=True).count()==1
            if OUT:page.screenshot(path=str(OUT/'TravelBook_V1.5.1_dm_preview.png'),full_page=True)
            # Old configuration is ignored; external links only, and private image selection works.
            page.evaluate("window.TRAVELBOOK_GOOGLE_PHOTOS={key:'OLD_KEY'};window.google={maps:{importLibrary:()=>{throw Error('Paid API called')}}};setTab('itinerary')")
            card=page.locator('.loc-photo').first;assert 'google.com/search?tbm=isch' in card.locator('.loc-photo-placeholder').get_attribute('href');card.locator('[data-action=locphoto-choose]').click();assert card.locator('[data-action=media-add]').count()==1;assert card.locator('[data-action=locphoto-google]').count()==0
            card.locator('[data-action=media-add]').click();page.locator('#media-input').set_input_files(sample);page.locator('#media-preview').wait_for(state='visible');page.locator('[data-action=media-save]').click();page.locator('.loc-photo-preview').first.wait_for()
            page.locator('[data-action=dm-open]').first.click();assert page.locator('[data-action=dm-research]').count()==0;assert page.locator('[data-action=dm-web]').count()==3
            page.evaluate("window.open=(url)=>{window.lastSearch=url};window.confirm=()=>true");page.locator('#dm-research-audience').select_option('兒童');page.locator('[data-action=dm-web][data-id=images]').click();assert 'tbm=isch' in page.evaluate('lastSearch');assert '兒童' in page.evaluate('decodeURIComponent(lastSearch)');assert page.evaluate('typeof TBCloud.researchDM')=='undefined';print('PASS: private photo upload, external product/image search, legacy key ignored, no paid controls')
            if OUT:page.screenshot(path=str(OUT/'TravelBook_V1.5.1_dm_preview.png'),full_page=True)


        assert not errors,errors;print(f'PASS: {width}px UI and navigation');context.close()
    browser.close()
