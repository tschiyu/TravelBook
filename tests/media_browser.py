"""Optional real browser RC acceptance. Serve this directory on port 8765 first.
Uses synthetic images only. Cloud permissions require a separate Supabase test project.
"""
from playwright.sync_api import sync_playwright
import os, io
from PIL import Image, ImageDraw
b=io.BytesIO();im=Image.new('RGB',(1200,800),'#8abdb0');d=ImageDraw.Draw(im);d.rectangle((400,0,800,800),fill='#eead66');im.save(b,'PNG');file={'name':'sample.png','mimeType':'image/png','buffer':b.getvalue()}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--no-sandbox'])
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,accept_downloads=True)
    page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:8765/');page.evaluate("if (!hasOpenBook()) { createLocal(C.demoSeed()); setTab('home'); }");page.wait_for_selector('.hero')
    page.locator('.hero-change').click();page.locator('#media-input').set_input_files(file);page.locator('#media-preview').wait_for(state='visible');page.locator('#crop-fit[aria-pressed=true]').wait_for();page.locator('#crop-fill').click();page.locator('#crop-zoom').fill('1.5');page.locator('#crop-y').fill('75');page.locator('[data-action=media-save]').click();page.wait_for_selector('.hero-photo');page.wait_for_function('document.querySelector(".hero-photo")?.naturalWidth > 0')
    page.reload();assert page.locator('.hero-photo').count()==1
    page.locator('#bottom-nav [data-tab=shopping]').click();page.locator('[data-action=edit-shop][data-id=""]').click();page.locator('[name=title]').fill('測試伴手禮');page.locator('#editor button[type=submit]').click();page.get_by_text('測試伴手禮',exact=True).wait_for()
    page.locator('[data-action=media-add][data-id$="|photo"]').first.click();page.locator('#media-input').set_input_files(file);page.locator('#media-preview').wait_for(state='visible');page.locator('#media-label').fill('商品照片');page.locator('[data-action=media-save]').click();page.get_by_text('商品照片',exact=True).wait_for();page.locator('[data-action=media-view]').first.click();page.locator('.media-full-image').wait_for();page.locator('[data-action=media-close]').click()
    page.locator('#bottom-nav [data-tab=expenses]').click();page.locator('[data-action=media-add][data-id$="|receipt"]').first.click();page.locator('#media-input').set_input_files(file);page.locator('#media-preview').wait_for(state='visible');page.locator('#media-label').fill('發票');page.locator('[data-action=media-save]').click();page.get_by_text('發票',exact=True).wait_for();page.reload();page.locator('#bottom-nav [data-tab=expenses]').click();page.get_by_text('發票',exact=True).wait_for();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.locator('#bottom-nav [data-tab=home]').click();page.locator('.hero-change').click();page.once('dialog',lambda d:d.accept());page.locator('#media-dialog [data-action=media-remove]').click();page.wait_for_selector('.hero-photo',state='detached');assert not errors,errors
    print('PASS: mobile cover crop, persistence, shopping image, expense receipt, preview, remove cover and no page errors.');browser.close()
