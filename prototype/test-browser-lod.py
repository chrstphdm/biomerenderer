from pathlib import Path
from playwright.sync_api import sync_playwright
p=Path(__file__).resolve().parent
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1450,'height':1000},device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content((p/'demo-offline.html').read_text())
    page.wait_for_function("document.querySelector('#metrics').textContent.includes('2400 cases')")
    stage=page.locator('#stage'); level=lambda:page.evaluate('renderer.getLOD().level')
    assert level()>0
    stage.screenshot(path=str(p/'preview-lod-auto.png'))
    page.select_option('#preset','dense');page.select_option('#aggregate','sum');page.select_option('#lod','0');stage.screenshot(path=str(p/'preview-lod0.png'))
    counts=[]
    for i in range(4):
        page.select_option('#lod',str(i));assert level()==i
        counts.append(page.evaluate('renderer.getLOD().draws'));stage.screenshot(path=str(p/f'preview-lod{i}.png'))
    assert counts[3]<counts[0],counts
    page.evaluate("()=>{window.lastCell=null;renderer.on('cellClick',c=>window.lastCell=c);}")
    target=page.evaluate('''()=>{const h=renderer.plan.hits.find(h=>h.x===20&&h.y===18);return renderer.worldToScreen(h.cx,h.cy)}''');stage.click(position=target)
    selected=page.evaluate('lastCell');assert (selected['x'],selected['y'])==(20,18) and selected['group']['size']==8
    assert selected['group']['aggregation']=='sum'
    page.select_option('#aggregate','presence');target=page.evaluate('''()=>{const h=renderer.plan.hits.find(h=>h.x===20&&h.y===18);return renderer.worldToScreen(h.cx,h.cy)}''');stage.click(position=target);assert all('total' not in v for v in page.evaluate('lastCell.group.categories').values())
    page.select_option('#lod','auto');page.evaluate('renderer.fitToView()');prev=level();page.evaluate('renderer.zoomAt(8)');assert level()<prev
    page.evaluate('renderer.zoomAt(.015)');assert level()==3
    page.select_option('#lod','false');assert level()==0
    page.select_option('#lod','auto');page.evaluate('renderer.fitToView()');assert level()>0
    assert not errors,errors
    print('OK Chromium Canvas : 4 LOD, changement automatique, désactivation, sélection du groupe, agrégation explicite, scènes denses. Draws:',counts)
    browser.close()
