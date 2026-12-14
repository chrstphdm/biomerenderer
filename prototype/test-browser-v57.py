from pathlib import Path
from playwright.sync_api import sync_playwright
p=Path(__file__).parent
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1450,'height':1000},device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content((p/'demo-offline.html').read_text());page.wait_for_function("document.querySelector('#metrics').textContent.includes('192 cases')",timeout=10000)
    page.select_option('#preset','zones');page.select_option('#lod','0');page.locator('#stage').screenshot(path=str(p/'preview-zones.png'))
    assert page.evaluate("renderer.plan.draws.some(d=>d.sprite?.startsWith('symbol/'))")
    page.select_option('#pollutionStyle','stacks');assert page.evaluate("renderer.plan.draws.some(d=>d.sprite?.startsWith('stack/'))")
    page.select_option('#pollutionStyle','zones');page.select_option('#tint','off');assert page.evaluate('renderer.plan.draws.filter(d=>d.visualOnly).length')==0
    page.select_option('#tint','blend');page.select_option('#preset','dense');page.select_option('#lod','3');assert page.evaluate("renderer.plan.draws.some(d=>d.sprite?.startsWith('zone/3/'))");page.locator('#stage').screenshot(path=str(p/'preview-lod3.png'))
    page.select_option('#lod','auto');page.evaluate('renderer.zoomAt(1/renderer.getCamera().scale)');assert page.evaluate('renderer.getLOD().level')==0
    assert not errors,errors
    print('OK Chromium Canvas : symboles, zones, ancien mode, opacité off, LOD automatique.',flush=True);browser.close()
