"""Actual Chromium UI, mocked reference-rate service and browser storage."""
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
window.fxCalls=[];window.fxFail=false;window.fxDelay=0;window.fetch=async(url)=>{const u=new URL(url);if(u.hostname!=='api.frankfurter.dev')throw Error('unexpected fetch');fxCalls.push(u.href);if(fxDelay)await new Promise(r=>setTimeout(r,fxDelay));if(fxFail)return {ok:false,status:429};const base=u.searchParams.get('base'),date=u.searchParams.get('date')||'2026-12-14';return {ok:true,json:async()=>[{base,quote:'TWD',rate:base==='KRW'?.023:base==='JPY'?.22:32,date}]}};"""
order=['core.js','cloud.js','sync.js','cloud-ui.js','planner.js','tools.js','assistant.js','media.js','app.js']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(320,700),(390,844),(430,932),(768,900),(1280,900)]:
        context=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500)
        page=context.new_page();page.set_default_timeout(5000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html,wait_until='domcontentloaded');page.add_script_tag(content=js)
        for f in order:page.add_script_tag(content=(ROOT/f).read_text())
        page.evaluate("if (!hasOpenBook()) { createLocal(C.demoSeed()); setTab('home'); }")
        page.locator('.hero').wait_for();page.evaluate("setTab('itinerary')")
        a=page.locator('[data-action=move-up][data-id=demo-e4]');assert a.is_visible();assert a.evaluate("x=>!x.closest('details')")
        a.evaluate("x=>x.scrollIntoView({block:'center'})");a.click();page.wait_for_function("state.events[3].id==='demo-e4'")
        b=page.locator('[data-action=move-down][data-id=demo-e4]');b.evaluate("x=>x.scrollIntoView({block:'center'})");b.click();page.wait_for_function("state.events[4].id==='demo-e4'")
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        if OUT and width==390:page.screenshot(path=str(OUT/'TravelBook_V2.1.0_itinerary.png'))
        page.evaluate("setTab('expenses');editor('expense','demo-x0')")
        method=page.locator('[name=method]');assert method.input_value()=='weight'
        if not method.is_visible():page.locator('#editor .form-section summary').first.click()
        slider=page.locator('[data-allocation-slider]').first;slider.fill('3');assert page.locator('[data-allocation]').first.input_value()=='3'
        method.select_option('amount');assert '64,000' in page.locator('#allocation-preview').inner_text()
        if OUT and width==390:page.screenshot(path=str(OUT/'TravelBook_V2.1.0_split.png'))
        page.locator('#editor button[type=submit]').click();page.wait_for_function("state.expenses.find(x=>x.id==='demo-x0').method==='amount'")
        assert page.evaluate("Object.values(C.shares(state.expenses[0])).reduce((a,b)=>a+b,0)===64000")
        page.evaluate("editor('expense','demo-x1')");assert page.locator('[name=method]').input_value()=='amount';page.locator('#editor [data-action=close]').first.click()
        page.evaluate("setTab('tasks')");check=page.locator('[data-task=t0]');check.check();page.wait_for_function("C.prepRows(state,'m1').find(t=>t.id==='t0').done")
        page.locator('.prep-person[data-id=m1]').click();assert check.is_checked();check.uncheck();page.wait_for_function("C.prepRows(state,'').find(t=>t.id==='t0').sharedCount===7")
        page.locator('.prep-person').first.click();assert check.evaluate('x=>x.indeterminate');assert not check.is_checked()
        if OUT and width==390:page.screenshot(path=str(OUT/'TravelBook_V2.1.0_prep.png'))
        page.locator('.prep-person[data-id=m1]').click();check.check();page.locator('.prep-person').first.click();assert check.is_checked()
        assert not errors,errors
        print(f'PASS {width}px: visible move arrows, actual sample weight-to-amount save, shared-member checkbox and aggregate',flush=True)
        context.close()
    browser.close()
