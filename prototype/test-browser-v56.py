from pathlib import Path
from playwright.sync_api import sync_playwright
p=Path(__file__).parent
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1450,'height':1000},device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content((p/'demo-offline.html').read_text());page.wait_for_function("document.querySelector('#metrics').textContent.includes('2400 cases')",timeout=8000)
    page.select_option('#preset','dense');page.locator('#stage').screenshot(path=str(p/'preview-dense.png'))
    page.select_option('#preset','stacks');page.select_option('#tint','segments');page.locator('#stage').screenshot(path=str(p/'preview-segments.png'))
    page.select_option('#tint','blend');page.locator('#stage').screenshot(path=str(p/'preview-blend.png'))
    page.select_option('#tint','off');assert page.evaluate('renderer.plan.draws.filter(d=>d.tint).length')==0
    page.select_option('#tint','blend');page.select_option('#preset','dense');page.select_option('#lod','0');page.evaluate('renderer.zoomAt(1/renderer.getCamera().scale)');page.evaluate('renderer.centerOn(renderer.plan.width/2,renderer.plan.height/2)');v=page.evaluate('renderer.getPerformance()');page.uncheck('#culling');all_=page.evaluate('renderer.getPerformance()');assert v['visible']<all_['visible'];page.check('#culling');page.click('#benchmark');page.wait_for_function("!document.querySelector('#exportBench').disabled",timeout=15000);print(page.locator('#benchResult').inner_text(),flush=True);assert not errors,errors
    print('OK Chromium Canvas: teintes, culling, benchmark',flush=True);browser.close()
