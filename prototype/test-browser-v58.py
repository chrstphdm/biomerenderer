from pathlib import Path
from playwright.sync_api import sync_playwright
p=Path(__file__).parent
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1450,'height':1000},device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content((p/'demo-offline.html').read_text());page.wait_for_function("document.querySelector('#metrics').textContent.includes('192 cases')",timeout=10000)
    page.select_option('#lod','0');page.locator('#stage').screenshot(path=str(p/'preview-zones.png'))
    page.uncheck('#fusion');assert page.evaluate("renderer.plan.draws.some(d=>/^zone\\/0\\/\\d+$/.test(d.sprite||''))");page.locator('#stage').screenshot(path=str(p/'preview-legacy.png'));page.check('#fusion')
    page.select_option('#pollutionStyle','map');assert page.evaluate("renderer.plan.draws.every(d=>! /^(symbol|agent|decor|stack)\\//.test(d.sprite||''))");page.locator('#stage').screenshot(path=str(p/'preview-map.png'))
    page.select_option('#pollutionStyle','zones');page.uncheck('input[value="pfas"]');assert page.evaluate("renderer.plan.hits.some(c=>c.pollutants.pfas>0)&&renderer.plan.draws.every(d=>d.category!=='pfas')");page.check('input[value="pfas"]')
    page.select_option('#preset','dense');page.select_option('#lod','3');assert page.evaluate("renderer.plan.draws.some(d=>d.sprite?.startsWith('zone/3/'))");page.locator('#stage').screenshot(path=str(p/'preview-lod3.png'))
    page.select_option('#lod','auto');page.evaluate('renderer.zoomAt(1/renderer.getCamera().scale)');assert page.evaluate('renderer.getLOD().level')==0
    page.select_option('#pollutionStyle','stacks');assert page.evaluate("renderer.plan.draws.some(d=>d.sprite?.startsWith('stack/'))")
    assert not errors,errors
    print('OK Chromium Canvas : fusion activable, mode cartographique, filtres, LOD, colonnes et screenshots.',flush=True);browser.close()
