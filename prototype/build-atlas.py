"""Offline asset build only: Node.js + pip install cairosvg pillow."""
import subprocess,json,io,hashlib
from PIL import Image
import cairosvg
from pathlib import Path
root=Path(__file__).resolve().parent
assets=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require("./artwork.cjs")))'],cwd=root))
# Fixed anchor and transparent gutters; deduplicate identical art.
W,H,AX,AY=80,112,40,78
COLS,ROWS=25,18
pages=[]; frames={}; seen={}
for name,svg in assets.items():
    if svg in seen:
        frames[name]=seen[svg];continue
    index=len(seen); page,slot=divmod(index,COLS*ROWS)
    if page==len(pages):pages.append(Image.new('RGBA',(COLS*W,ROWS*H)))
    x,y=(slot%COLS)*W,(slot//COLS)*H
    content=f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="{-AX} {-AY} {W} {H}" shape-rendering="crispEdges">{svg}</svg>'
    img=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=content.encode()))).convert('RGBA')
    pages[page].paste(img,(x,y));f=[page,x,y,W,H];frames[name]=f;seen[svg]=f
import base64
encoded=[]
for i,img in enumerate(pages):
    out=io.BytesIO();img.save(out,format='PNG',optimize=True);encoded.append('data:image/png;base64,'+base64.b64encode(out.getvalue()).decode())
manifest={'anchor':[AX,AY],'pages':encoded,'frames':frames}
(root/'atlas.js').write_text('/* Generated artwork atlas — do not edit. */\n(function(r){const a='+json.dumps(manifest,separators=(',',':'))+';if(typeof module!=="undefined"&&module.exports)module.exports=a;else r.BiomeAtlas=a;})(globalThis);\n')
print(len(assets),'keys;',len(seen),'unique frames;',len(pages),'pages')
