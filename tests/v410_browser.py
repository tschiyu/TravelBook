"""V4.1 UI regression using a temporary local origin and fixture data."""
from v400_browser import ROOT, StaticSite
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright

OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None
def run(browser,url,w):
    ctx=browser.new_context(viewport={'width':w,'height':844 if w<500 else 930},is_mobile=w<500,has_touch=w<500,locale='zh-TW',service_workers='block',device_scale_factor=2 if w==390 and OUT else 1)
    ctx.route('**/*',lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
    p=ctx.new_page();errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.set_default_timeout(10000);p.goto(url)
    p.locator('.sample-link').wait_for()
    p.evaluate("""async () => {
      const s=C.newTrip({title:'濟州島旅行測試',start:'2027-04-28',end:'2027-04-29',country:'韓國'},2);
      s.places=[{id:'snoopy',title:'史努比庭園',korean:'스누피가든',address:'제주특별자치도 제주시 구좌읍',map:'',lat:'',lng:'',note:'適合親子旅遊',category:'景點',duration:'',photo:'',votes:[]}];
      createLocal(s);setTab('places');smartRoadSet(false);
    }""")
    def el(s):return p.locator(s)
    def submit():
      el('#editor button[type=submit]').click()
      el('#dialog').wait_for(state='hidden')
    def shot(name):
      if OUT and w==390:
        OUT.mkdir(parents=True,exist_ok=True);p.evaluate('document.fonts.ready');p.screenshot(path=str(OUT/(name+'.png')),animations='disabled')
    # Upload a real favorite photo before scheduling; retain a single image record.
    el('[data-action=locphoto-choose]').click()
    el('.loc-photo-chooser [data-action=media-add]').click()
    el('#media-input').set_input_files(str(ROOT/'assets/icon-512.png'))
    el('#media-preview').wait_for(state='visible');el('#media-label').fill('收藏測試照片')
    el('#media-dialog [data-action=media-save]').click()
    el('#media-dialog').wait_for(state='hidden')
    el('.loc-photo-preview').wait_for()
    el('[data-action=place-add-day]').click()
    el('#editor [name=time]').fill('09:00')
    submit()
    eid=p.evaluate("state.events[0].id")
    assert p.evaluate("state.events[0].sourcePlace==='snoopy'&&state.media.length===1")
    # Normal scheduling form route.
    p.evaluate("setTab('itinerary')")
    row=el('[data-event-row="'+eid+'"]')
    row.locator('.shared-photo-note').wait_for()
    assert row.locator('.loc-photo-preview img').evaluate('e=>e.naturalWidth>0')
    assert row.locator('.photo-dismiss').count()==0
    row.locator('.loc-photo-preview').click()
    el('.media-full-image').wait_for();el('[data-action=media-close]').click()
    # Schedule same favorite on day 2 using quick picker, also inherits existing image.
    p.evaluate("day=1;setTab('itinerary');planInsert('snoopy')")
    p.wait_for_function("state.events.length===2")
    assert el('.shared-photo-note').count()==1
    assert p.evaluate("state.media.length===1")
    # Add day 1 next two stops by quick insertion then set time and incoming leg.
    p.evaluate("""async ()=>{
      day=0;await planInsert('','午餐');await planInsert('','海邊');
      await mutate(n=>{
        const q=n.events.filter(e=>e.date===n.trip.start);
        Object.assign(q[1],{time:'10:30',drive:'20',duration:'30'});
        Object.assign(q[2],{time:'12:00',drive:'15',duration:'40'});
      });setTab('itinerary');
    }""")
    row.locator('.stay-value[data-source=auto]').get_by_text('70 分',exact=False).wait_for()
    shot('v410_day')
    # In editor the auto-filled value is shown and responds without saving.
    row.locator('[data-action=edit-event]').click()
    assert el('#editor [name=duration]').input_value()=='70'
    assert el('#editor [name=duration]').evaluate('e=>e.readOnly')
    el('#editor [name=time]').fill('09:15')
    assert el('#editor [name=duration]').input_value()=='55'
    el('#editor [name=duration]').scroll_into_view_if_needed()
    shot('v410_editor')
    submit()
    assert '55 分' in row.locator('.stay-value').inner_text()
    # Edit next incoming travel time and previous stay recalculates.
    el('[data-event-row]').nth(1).locator('[data-action=edit-event]').click()
    el('#editor [name=drive]').fill('30');submit()
    assert '45 分' in row.locator('.stay-value').inner_text()
    el('[data-event-row]').nth(1).locator('[data-action=edit-event]').click()
    el('#editor [name=drive]').fill('90');submit()
    assert row.locator('.stay-conflict').inner_text()=='時間衝突'
    # Manual override for special cases, then switch back to auto.
    row.locator('[data-action=edit-event]').click()
    el('#editor [name=durationManual]').check()
    el('#editor [name=duration]').fill('25');submit()
    assert row.locator('.stay-value').get_attribute('data-source')=='manual'
    row.locator('[data-action=edit-event]').click()
    el('#editor [name=durationManual]').uncheck();submit()
    assert row.locator('.stay-conflict').count()==1
    # Cancel next stop, stale incoming leg of following stop must be removed.
    el('[data-event-row]').nth(1).locator('[data-action=edit-event]').click()
    el('#editor [name=status]').select_option('取消');submit()
    assert p.evaluate("state.events.filter(e=>e.date===state.trip.start).at(-1).drive==='';")
    assert row.locator('.stay-value').get_attribute('data-source')=='manual'
    # No duplicate stored, inherited photo in album + booklet selection.
    p.evaluate("setTab('album')")
    assert el('.album-print').count()==3
    assert p.evaluate("bookletSelection(state,false,true).filter(x=>x.m.target==='snoopy').length===2")
    p.reload();p.evaluate("day=0;setTab('itinerary')")
    row.locator('.shared-photo-note').wait_for()
    assert p.evaluate("state.media.length===1")
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    assert not errors,errors
    ctx.close();print('PASS',w,'actual upload, both entry paths, inherited viewer/album/booklet, live editor auto fill, recalculation, conflict/manual/cancel and reload')

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(StaticSite,directory=str(ROOT))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None)
                for width in [390,320,1280]:run(b,'http://127.0.0.1:%d/'%server.server_port,width)
                b.close()
        finally:server.shutdown()
