from pathlib import Path
from playwright.sync_api import sync_playwright
p=Path(__file__).parent
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1450,'height':1000},device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content((p/'demo-offline.html').read_text());page.wait_for_function("document.querySelector('#metrics').textContent.includes('192 cases')",timeout=12000)
    page.select_option('#lod','0');page.wait_for_timeout(250)
    assert page.evaluate('renderer.plan.draws.some(d=>d.ambient)')
    page.locator('#stage').screenshot(path=str(p/'preview-zones.png'))
    page.uncheck('#ambient');assert page.evaluate('!renderer.plan.draws.some(d=>d.ambient)')
    page.check('#ambient');assert page.evaluate('renderer.plan.draws.some(d=>d.ambient)')
    # change LOD without recompiling scene; manual API and automatic camera use same path
    assert page.evaluate("renderer.setLOD(2); Boolean(renderer.previous)")
    page.wait_for_function('!renderer.previous',timeout=3000)
    assert page.evaluate('renderer.getLOD().level')==2
    page.evaluate('renderer.setLOD(0)');page.wait_for_timeout(250)
    page.evaluate("renderer.emit('cellHover',renderer.plan.hits[0])")
    assert page.evaluate('Boolean(renderer.hoverCell)')
    page.uncheck('#hover');page.evaluate("renderer.emit('cellHover',renderer.plan.hits[0])");assert page.evaluate('!renderer.hoverCell')
    page.check('#hover');page.uncheck('#quantitative');assert page.evaluate('renderer.plan.draws.filter(d=>d.visualOnly).every(d=>d.alpha===.82)')
    page.check('#quantitative');assert page.evaluate('renderer.plan.draws.some(d=>d.visualOnly&&d.alpha<.82)')
    page.select_option('#preset','dense');page.select_option('#lod','3');page.wait_for_timeout(300);page.locator('#stage').screenshot(path=str(p/'preview-lod3.png'))
    page.select_option('#pollutionStyle','map');assert page.evaluate('!renderer.plan.draws.some(d=>d.ambient)')
    page.select_option('#pollutionStyle','stacks');assert page.evaluate("renderer.plan.draws.some(d=>d.sprite?.startsWith('stack/'))")
    assert not errors,errors
    print('OK Chromium Canvas V5.9 : effets, fondu, survol, intensité, LOD, modes précédents.',flush=True);browser.close()
