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
import io
from PIL import Image
b=io.BytesIO();Image.new('RGB',(100,100),'#2a8574').save(b,'PNG');file={'name':'test-receipt.png','mimeType':'image/png','buffer':b.getvalue()}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(390,844),(320,700),(1280,900)]:
        context=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500)
        page=context.new_page();page.set_default_timeout(6000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html,wait_until='domcontentloaded');page.add_script_tag(content=js)
        for f in order:page.add_script_tag(content=(ROOT/f).read_text())
        page.evaluate("if (!hasOpenBook()) { createLocal(C.demoSeed()); setTab('home'); }")
        page.locator('.hero').wait_for();page.evaluate("setTab('expenses');editor('expense')")
        page.wait_for_function("document.querySelector('[name=rate]').value==='0.023'")
        assert '最新參考值' in page.locator('#fx-status').inner_text()
        def bounds():
            assert page.evaluate("document.querySelector('#editor .dialog-foot').getBoundingClientRect().bottom<=document.querySelector('#dialog').getBoundingClientRect().bottom+1")
            assert page.evaluate("Array.from(document.querySelectorAll('#fields input,#fields select,#fields textarea')).filter(x=>x.getBoundingClientRect().width>0).every(x=>x.getBoundingClientRect().right<=document.querySelector('#fields').getBoundingClientRect().right+1)")
        bounds()
        page.locator('#editor [name=title]').fill('測試收據')
        page.locator('#editor [name=amount]').fill('100000')
        page.locator('#editor [name=date]').fill('2027-04-29')
        page.wait_for_function("document.querySelector('[name=rate]').value==='0.023'")
        assert page.evaluate("Array.from(document.querySelector('[name=event]').options).slice(1).every(o=>state.events.find(e=>e.id===o.value).date==='2027-04-29')")
        page.locator('#editor [name=event]').select_option(index=1)
        page.locator('#expense-photo').set_input_files(file)
        if OUT and width==390:
            page.evaluate("document.querySelector('#fields').scrollTop=0")
            page.screenshot(path=str(OUT/'TravelBook_V1.5.3_expense.png'))
        page.locator('#editor .form-section summary').first.click();page.locator('#editor [name=method]').select_option('weight');page.locator('[data-allocation-slider]').first.fill('2')
        assert page.locator('[data-allocation]').first.input_value()=='2'
        assert '2,300' in page.locator('#allocation-preview').inner_text()
        if OUT and width==390:
            page.evaluate("document.querySelector('#editor .form-section').scrollIntoView({block:'start'})")
            page.screenshot(path=str(OUT/'TravelBook_V1.5.3_split.png'))
        page.locator('#editor button[type=submit]').click();page.wait_for_function("state.expenses.some(x=>x.title==='測試收據')")
        assert page.evaluate("(()=>{const e=state.expenses.find(x=>x.title==='測試收據');return e.fxSource==='Frankfurter'&&e.rate===.023&&e.date==='2027-04-29'&&state.events.find(x=>x.id===e.event).date===e.date&&C.mediaFor(state,'expense',e.id).length===1&&Object.values(C.shares(e)).reduce((a,b)=>a+b,0)===2300})()")
        page.evaluate("editor('expense',state.expenses.find(x=>x.title==='測試收據').id)")
        assert page.locator('[name=rate]').input_value()=='0.023'
        page.locator('[name=method]').select_option('amount')
        assert '2,300' in page.locator('#allocation-preview').inner_text()
        page.locator('[data-allocation-slider]').first.fill('500')
        assert '加總必須等於' in page.locator('#allocation-preview').inner_text()
        page.locator('[name=method]').select_option('weight')
        page.locator('[name=date]').fill('2026-12-10');page.wait_for_function("document.querySelector('#fx-status').textContent.includes('2026-12-10')")
        assert page.locator('[name=event]').locator('option').count()==1
        assert page.evaluate("fxCalls.some(u=>u.includes('date=2026-12-10'))")
        page.locator('[name=currency]').select_option('TWD');assert page.locator('[name=rate]').input_value()=='1'
        page.evaluate('fxDelay=250');page.locator('[name=currency]').select_option('JPY');page.locator('[name=rate]').fill('0.25');page.wait_for_timeout(400);assert page.locator('[name=rate]').input_value()=='0.25'
        page.evaluate('fxFail=true');page.locator('[name=currency]').select_option('USD');page.wait_for_function("document.querySelector('#fx-status').textContent.includes('失敗')")
        assert page.locator('[name=rate]').input_value()==''
        page.locator('#editor [data-action=close]').first.click()
        for typ in ['event','place','shop','task','hotel','car','flight','trip','new-trip','member','repayment','luggage','packing']:
            page.evaluate(f"editor('{typ}')");bounds();page.locator('#editor [data-action=close]').first.click()
        for tab in ['home','itinerary','expenses','shopping','travel','tasks','settings','places','tools','assistant','library','ontrip']:
            page.evaluate(f"setTab('{tab}')")
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),tab
        assert not errors,errors
        print(f'PASS {width}px: all editor bounds, expense date filter, automatic FX, manual override, failure, slider, receipt and saved totals',flush=True)
        context.close()
    browser.close()
