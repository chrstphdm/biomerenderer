from pathlib import Path
from playwright.sync_api import sync_playwright
p=Path(__file__).resolve().parent
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1450,'height':1000},device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content((p/'demo.html').read_text().replace('<script src="https://cdn.jsdelivr.net/npm/pixi.js@8.23.0/dist/pixi.min.js" integrity="sha384-IGfYrdVH+mWT/lAfomOiw9gRIY0pOGCN3enQE3TBB6FWluTVVh4hlXDzNotZYUcv" crossorigin="anonymous"></script>',''))
    page.wait_for_function("document.querySelector('#metrics').textContent.includes('2400 cases')")
    page.select_option('#preset','landscape');page.select_option('#lod','0')
    stage=page.locator('#stage');stage.screenshot(path=str(p/'preview-global.png'))
    def cam():return page.evaluate('renderer.getCamera()')
    def near(a,b,t=.001):assert abs(a-b)<t,(a,b)
    box=stage.bounding_box();x=round(box['x']+box['width']*.45)-box['x'];y=round(box['y']+box['height']*.48)-box['y']
    w=page.evaluate('([x,y])=>renderer.screenToWorld(x,y)',[x,y]);before=cam()
    page.mouse.move(box['x']+x,box['y']+y);page.mouse.wheel(0,-400);page.wait_for_function('(s)=>renderer.getCamera().scale>s',arg=before['scale'])
    after=page.evaluate('([x,y])=>renderer.screenToWorld(x,y)',[x,y]);near(w['x'],after['x']);near(w['y'],after['y']);stage.screenshot(path=str(p/'preview-zoom.png'))
    before=cam();page.mouse.down(button='right');page.mouse.move(box['x']+x+65,box['y']+y+40,steps=5);page.mouse.up(button='right');after=cam();near(after['x']-before['x'],65);near(after['y']-before['y'],40)
    page.evaluate("()=>{window.lastCell=null;renderer.on('cellClick',c=>window.lastCell=c);}")
    hit=page.evaluate('''()=>{const c=renderer.getCamera();const h=renderer.plan.hits.find(h=>{let p=renderer.worldToScreen(h.cx,h.cy);return p.x>20&&p.x<c.width-20&&p.y>20&&p.y<c.height-20});return {x:h.x,y:h.y,p:renderer.worldToScreen(h.cx,h.cy)}}''')
    stage.click(position=hit['p']);selected=page.evaluate('lastCell');assert (selected['x'],selected['y'])==(hit['x'],hit['y'])
    before=cam();page.keyboard.press('ArrowRight');near(cam()['x'],before['x']-60);page.keyboard.press('Home');assert cam()['fitted']
    page.locator('#plus').click();page.locator('#plus').click();box=stage.bounding_box();x=box['x']+300;y=box['y']+250
    page.mouse.move(x,y);before=cam();page.mouse.down(button='middle');page.mouse.move(x+40,y+30);page.mouse.up(button='middle');near(cam()['x']-before['x'],40);near(cam()['y']-before['y'],30)
    page.locator('#stage canvas').focus();page.keyboard.down('Space');page.mouse.move(x,y);before=cam();page.mouse.down();page.mouse.move(x+40,y+30);page.mouse.up();page.keyboard.up('Space');near(cam()['x']-before['x'],40);near(cam()['y']-before['y'],30)
    p0=page.evaluate('renderer.screenToWorld(300,250)');page.mouse.dblclick(x,y);p1=page.evaluate('renderer.screenToWorld(renderer.camera.width/2,renderer.camera.height/2)');near(p0['x'],p1['x']);near(p0['y'],p1['y'])
    page.locator('#home').click();assert cam()['fitted']
    page.locator('#plus').click();before=cam();page.check('#grid');near(cam()['scale'],before['scale']);near(cam()['x'],before['x']);page.uncheck('#grid')
    page.select_option('#preset','large');page.wait_for_function("document.querySelector('#metrics').textContent.includes('2400 cases')");stage.screenshot(path=str(p/'preview-large.png'))
    page.locator('#plus').click();page.locator('#plus').click();before=cam();center=page.evaluate('renderer.screenToWorld(renderer.camera.width/2,renderer.camera.height/2)');page.set_viewport_size({'width':1550,'height':1050});page.wait_for_function('(w)=>renderer.getCamera().width!==w',arg=before['width']);after=page.evaluate('renderer.screenToWorld(renderer.camera.width/2,renderer.camera.height/2)');near(center['x'],after['x']);near(center['y'],after['y']);page.locator('#home').click();assert cam()['fitted']
    assert not errors,errors
    page.evaluate('renderer.destroy()');assert page.locator('#stage canvas').count()==0
    browser.close();print('OK Chromium Canvas : zoom ancré, pan droit, sélection après zoom/pan, clavier, maintien caméra, carte 2400 cases, resize, fit.')
