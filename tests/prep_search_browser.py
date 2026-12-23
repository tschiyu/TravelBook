"""Actual Chromium UI, mocked multilingual place services and browser storage."""
import base64, re, sys, os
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
window.searchCalls=[];window.fetch=async(url)=>{const u=new URL(url);searchCalls.push(u.href);if(u.hostname==='zh.wikipedia.org')return {ok:true,json:async()=>({query:{pages:[{coordinates:[{lat:33.4,lon:126.6}],langlinks:[{lang:'en',title:'Demo Garden'}]}]}})};if(u.hostname!=='photon.komoot.io')throw Error('unexpected fetch');const q=u.searchParams.get('q');return {ok:true,json:async()=>({features:q.includes('Snoopy Garden')||q.includes('Demo Garden')?[{type:'Feature',geometry:{type:'Point',coordinates:[126.6,33.4]},properties:{name:q.includes('Snoopy')?'SNOOPY GARDEN':'Demo Garden',city:'濟州市',country:'韓國',osm_key:'tourism',osm_value:'attraction'}}]:[]})}};"""
order=['core.js','cloud.js','sync.js','cloud-ui.js','planner.js','tools.js','assistant.js','media.js','app.js']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or '/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(320,700),(390,844),(430,932),(768,1024),(1280,900)]:
        context=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500)
        page=context.new_page();page.set_default_timeout(9000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html,wait_until='domcontentloaded');page.add_script_tag(content=js)
        for f in order:page.add_script_tag(content=(ROOT/f).read_text())
        page.evaluate("if (!hasOpenBook()) { createLocal(C.demoSeed()); setTab('home'); }")
        page.locator('.hero').wait_for()
        page.evaluate("setTab('ontrip')")
        def day_bounds():
            assert page.evaluate("""()=>{const a=[...document.querySelectorAll('.travel-day-select button')];return a.length===5&&a.every((x,i)=>{const r=x.getBoundingClientRect();return x.scrollWidth<=x.clientWidth+1&&(!i||r.left>=a[i-1].getBoundingClientRect().right-1)&&[...x.children].every(c=>c.getBoundingClientRect().right<=r.right+1&&c.getBoundingClientRect().left>=r.left-1)})}""")
        day_bounds();page.locator('.travel-day-select button').last.click();day_bounds()
        assert '05-02' in page.locator('.travel-focus').inner_text()
        assert page.evaluate("(()=>{const a=document.querySelector('.travel-day-select .active').getBoundingClientRect(),b=document.querySelector('.travel-day-select').getBoundingClientRect();return a.left>=b.left-1&&a.right<=b.right+1})()")
        if OUT and width==390:page.screenshot(path=str(OUT/'TravelBook_V1.5.4_ontrip.png'))
        page.evaluate("setTab('tasks')");page.evaluate("state.tasks=[];render()");before=page.evaluate('state.tasks.length');page.locator('[data-action=prep-template][data-id=all]').click();page.wait_for_function(f'state.tasks.length==={before}+8')
        page.locator('[data-action=prep-template][data-id=all]').click();assert page.evaluate(f'state.tasks.length==={before}+8')
        page.locator('.prep-person').nth(1).click();page.locator('[data-task]').first.check();assert page.evaluate('C.prepProgress(state,C.activeMembers(state)[0].id).done===1');page.locator('.prep-person').nth(2).click();assert page.evaluate('C.prepProgress(state,C.activeMembers(state)[1].id).done===0');assert page.locator('[data-task]:checked').count()==0
        if OUT and width==390:
            page.locator('#toast').evaluate("el=>el.style.display='none'");page.screenshot(path=str(OUT/'TravelBook_V1.5.4_prep.png'))
        page.locator('[data-action=prep-add]').click();assert page.evaluate("document.querySelector('#editor [name=owner]').value===C.activeMembers(state)[1].id");page.locator('#editor [name=title]').fill('個人確認項目');page.locator('#editor button[type=submit]').click();page.wait_for_function("state.tasks.some(t=>t.title==='個人確認項目'&&t.owner===C.activeMembers(state)[1].id)")
        for tab in ['home','itinerary','expenses','shopping','travel','tasks','settings','places','tools','assistant','library','ontrip','cloud','mapstudio','more']:
            page.evaluate(f"setTab('{tab}')")
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(width,tab)
        page.evaluate("detailSelection={target:'event|'+state.events[0].id,scope:detailScope()};setTab('detail')")
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(width,'detail')
        # With a long unbroken place title and long trip name, also verify layout and the date scroll container.
        page.evaluate("state.trip.title='A'.repeat(90);state.events[0].title='長景點名稱'.repeat(25);setTab('ontrip')")
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(width,'long text')
        page.evaluate("for(const x of [...state.places,...state.events])if(/snoopy|史努比|스누피/i.test(x.title+' '+x.korean)){x.title='其他景點';x.korean='';x.address='濟州';}setTab('itinerary');planView='list';render();openAddPicker('region')")
        page.locator('#add-keyword').fill('史努比');page.locator('.photon-result').first.wait_for();assert 'SNOOPY GARDEN' in page.locator('.photon-result').first.inner_text();assert page.evaluate("searchCalls.some(x=>decodeURIComponent(x).includes('Snoopy+Garden'))")
        if OUT and width==390:page.screenshot(path=str(OUT/'TravelBook_V1.5.4_search.png'))
        page.locator('.photon-result [data-action=addpick-insert]').first.click();page.wait_for_function("state.events.some(e=>e.title==='SNOOPY GARDEN'&&e.lat==='33.4')")
        if width==390:
            page.evaluate("openAddPicker('region')");page.locator('#add-keyword').fill('未知庭園');page.locator('.photon-result').first.wait_for();assert 'Demo Garden' in page.locator('.photon-result').first.inner_text();assert page.evaluate("searchCalls.some(x=>x.includes('zh.wikipedia.org'))")
        assert not errors,errors
        print(f'PASS {width}px: 16 page overflow checks, date tab overlap, separate preparation, template, owner preset, multilingual search',flush=True)
        context.close()
    browser.close()
