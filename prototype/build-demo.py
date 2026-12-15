from pathlib import Path
p=Path(__file__).resolve().parent
libs=[(p/f).read_text() for f in ['scene.js','atlas.js','camera.js','effects.js','lod.js','spatial.js','renderer.js']]
(p/'biomes-v5.9.js').write_text('\n'.join(libs))
(p/'demo.html').write_text((p/'demo-template.html').read_text().replace('<!-- LIBRARIES -->','\n'.join('<script>\n'+s+'\n</script>' for s in libs)).replace('<!-- FALLBACK -->','<script>\n'+(p/'demo-fallback.js').read_text()+'\n</script>').replace('/* EXAMPLE */',(p/'example.json').read_text()))

(p/'demo-offline.html').write_text((p/'demo.html').read_text().replace('<script src="https://cdn.jsdelivr.net/npm/pixi.js@8.23.0/dist/pixi.min.js" integrity="sha384-IGfYrdVH+mWT/lAfomOiw9gRIY0pOGCN3enQE3TBB6FWluTVVh4hlXDzNotZYUcv" crossorigin="anonymous"></script>',''))
