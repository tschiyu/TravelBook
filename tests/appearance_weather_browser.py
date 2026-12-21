"""Chromium UI checks with mocked browser storage/weather service."""
import os
import base64,re,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
ROOT=Path(__file__).resolve().parents[1];OUT=Path(sys.argv[1]) if len(sys.argv)>1 else None
html=(ROOT/'index.html').read_text();html=re.sub(r'<link[^>]+>','',html);html=re.sub(r'<script\b[^>]*>.*?</script>','',html,flags=re.S)
css=(ROOT/'style.css').read_text()
for name in ['jeju.svg','icon-192.png']:
    mime='image/svg+xml' if name.endswith('.svg') else 'image/png';data='data:'+mime+';base64,'+base64.b64encode((ROOT/'assets'/name).read_bytes()).decode();html=html.replace('assets/'+name,data);css=css.replace('assets/'+name,data)
html=html.replace('</head>','<base href="https://test-app.invalid/"><style>'+css+'</style></head>')
js=r'''for(const name of ['localStorage','sessionStorage']){const m=new Map();Object.defineProperty(window,name,{value:{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}})};window.TRAVELBOOK_CLOUD={};window.confirm=()=>true;window.weatherCalls=[];window.fetch=async(url)=>{const u=new URL(url);weatherCalls.push(u.href);if(u.hostname==='geocoding-api.open-meteo.com'){if(u.searchParams.get('name')==='失敗')throw Error('offline');return {ok:true,json:async()=>({results:[{id:123,name:'仁川',admin1:'仁川廣域市',country:'韓國',country_code:'KR',latitude:37.456,longitude:126.705},{id:124,name:'錯誤國家',country_code:'US',latitude:38,longitude:120}]})}};if(u.hostname==='api.open-meteo.com')return {ok:true,json:async()=>({daily:{time:['2026-12-15','2026-12-16'],temperature_2m_min:[5,6],temperature_2m_max:[12,13],precipitation_probability_max:[10,20],weather_code:[0,2]}})};throw Error('unexpected fetch: '+u.hostname)};'''
order=['core.js','cloud.js','sync.js','cloud-ui.js','planner.js','tools.js','assistant.js','media.js','app.js']
img=Image.new('RGB',(720,480),(55,135,170));buf=BytesIO();img.save(buf,format='JPEG');file={'name':'cover.jpg','mimeType':'image/jpeg','buffer':buf.getvalue()}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(320,700),(390,844),(430,932),(768,1024),(1280,900)]:
        ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500,color_scheme='light',accept_downloads=True)
        ctx.route("https://test-app.invalid/assets/*", lambda route: route.fulfill(path=ROOT/"assets"/Path(route.request.url.split("?")[0]).name))
        page=ctx.new_page();page.set_default_timeout(10000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html,wait_until='domcontentloaded');page.add_script_tag(content=js)
        for f in order:page.add_script_tag(content=(ROOT/f).read_text())
        page.evaluate("if (!hasOpenBook()) { createLocal(C.demoSeed()); setTab('home'); }")
        page.locator('.hero').wait_for();page.evaluate("setTab('settings')")
        page.locator('#appearance-mode').select_option('dark');assert page.evaluate("document.documentElement.dataset.theme==='dark'&&localStorage.getItem(THEME_KEY)==='dark'")
        assert page.evaluate("getComputedStyle(document.querySelector('.settings-trip')).backgroundColor==='rgb(27, 48, 76)'")
        for tab in ['home','itinerary','expenses','shopping','travel','tasks','settings','places','tools','assistant','library','ontrip','cloud','mapstudio','more']:
            page.evaluate(f"setTab('{tab}')");assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(width,tab)
        page.evaluate("detailSelection={target:'event|'+state.events[0].id,scope:detailScope()};setTab('detail')");assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        if OUT and width==390:
            page.evaluate("setTab('home')");page.screenshot(path=str(OUT/'TravelBook_V2.1.0_dark.png'))
        page.evaluate("setTab('settings')");page.locator('#appearance-mode').select_option('system');page.emulate_media(color_scheme='dark');page.wait_for_function("document.documentElement.dataset.theme==='dark'");page.emulate_media(color_scheme='light');page.wait_for_function("document.documentElement.dataset.theme==='light'");page.locator('#appearance-mode').select_option('light');assert page.evaluate("localStorage.getItem(THEME_KEY)==='light'")
        if OUT and width==390:
            page.evaluate("setTab('home')");page.screenshot(path=str(OUT/'TravelBook_V2.1.0_light.png'))
        page.evaluate("setTab('settings');editor('trip')");page.locator('#weather-city-query').fill('韓國');page.locator('[data-action=weather-editor-search]').click();page.locator('#weather-city-results [data-id=city-KR-Jeju-City]').click();assert page.evaluate("document.querySelector('#editor').elements.weatherName.value==='濟州市'");page.locator('#editor button[type=submit]').click();page.wait_for_function("state.trip.weatherName==='濟州市'")
        page.evaluate("setTab('tools')");page.locator('[data-action=tool-weather]').click();page.wait_for_function("toolWeather?.title==='濟州市'");assert '近期天氣' in page.locator('#main').inner_text();assert page.evaluate("weatherCalls.some(x=>x.includes('latitude=33.50972'))")
        if OUT and width==390:page.screenshot(path=str(OUT/'TravelBook_V2.1.0_weather.png'))
        page.locator('#weather-tool-query').fill('仁川');page.locator('[data-action=weather-tool-search]').click();page.locator('#weather-tool-results [data-id=weather-123]').wait_for();assert page.locator('#weather-tool-results button').count()==1;assert page.evaluate("weatherCalls.some(x=>x.includes('countryCode=KR'))");page.locator('#weather-tool-results [data-id=weather-123]').click();page.wait_for_function("state.trip.weatherName==='仁川'&&toolWeather?.title==='仁川'")
        if width==390:
            page.locator('#weather-tool-query').fill('失敗');page.locator('[data-action=weather-tool-search]').click();page.wait_for_function("document.querySelector('#weather-tool-results').textContent.includes('offline')");assert page.evaluate("state.trip.weatherName==='仁川'")
        page.evaluate("setTab('library');editor('new-trip','',{title:'封面測試',country:'韓國',start:'2027-04-28',end:'2027-05-02'})")
        page.locator('#new-cover-input').set_input_files(file);page.locator('#new-cover-canvas').wait_for();page.locator('#new-cover-crop-fit[aria-pressed=true]').wait_for();page.locator('#new-cover-crop-fill').click();page.locator('#new-cover-crop-zoom').evaluate("el=>{el.value=2;el.dispatchEvent(new Event('input',{bubbles:true}))}");assert page.evaluate("editing.coverImage&&C.mediaFor(state,'cover','cover').length===0")
        page.locator('#weather-city-results [data-id=city-KR-Jeju-City]').click();assert page.evaluate("document.querySelector('#editor').elements.weatherName.value==='濟州市'")
        assert page.evaluate("document.querySelector('#dialog').scrollWidth<=document.querySelector('#dialog').clientWidth+1")
        if OUT and width==390:
            page.locator('.new-cover-box').scroll_into_view_if_needed();page.screenshot(path=str(OUT/'TravelBook_V2.1.0_cover.png'))
        page.locator('#editor button[type=submit]').click();page.wait_for_function("state.trip.title==='封面測試'&&C.mediaFor(state,'cover','cover').length===1")
        assert page.evaluate("C.MEDIA_DATA.test(C.mediaFor(state,'cover','cover')[0].src)&&state.trip.weatherName==='濟州市'");page.locator('.hero-photo').wait_for();assert page.evaluate("document.querySelector('.hero-photo').src.startsWith('data:image/jpeg')")
        assert not errors,errors
        print(f'PASS {width}px: 16 dark page widths, system theme, weather country/forecast, city result, draft cover/crop/create',flush=True);ctx.close()
    browser.close()
