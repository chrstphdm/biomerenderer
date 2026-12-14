const {test}=require("node:test");
const A=require("node:assert/strict");
const {inspectScene,renderFrame,defineAssetPack,builtInCatalog}=require("../dist");
const {createAssets}=require("../dist/assets.js");
const createScene=require("../dist/internal/scene.js");
const createEffects=require("../dist/internal/effects.js");
const assets=createAssets(defineAssetPack()),engine=createScene(builtInCatalog,assets);
const input={width:3,height:1,cells:[{x:0,y:0,pollutants:{pfas:2}},{x:1,y:0,pollutants:{pfas:8}},{x:2,y:0,pollutants:{pfas:12}}]};
const symbols=p=>p.draws.filter(d=>d.sprite?.startsWith("symbol/")).sort((a,b)=>a.cellX-b.cellX);
test("value scale is opt-in, bounded and based on logical layer reference",()=>{
 const before=structuredClone(input),draw=o=>symbols(engine.compileScene(input,{labels:true,...o})).map(d=>d.scale);
 A.deepEqual(draw({}),[1,1,1]);
 A.deepEqual(draw({symbolScale:{mode:"value",reference:{pfas:10}}}),[.4,.8,1]);
 const auto=draw({symbolScale:{mode:"value"}});A.equal(auto[0],.4);A.ok(Math.abs(auto[1]-2/3)<1e-12);A.equal(auto[2],1);
 A.deepEqual(input,before);
 const publicScene={width:3,height:1,cells:input.cells.map(({pollutants,...c})=>({...c,layers:pollutants}))};
 A.deepEqual(inspectScene(publicScene,{symbolScale:{mode:"value"}}),inspectScene(publicScene));
});
test("invalid size options fail and multi-layer slots remain bounded",()=>{
 for(const symbolScale of [null,{mode:"bad"},{mode:"value",reference:{missing:1}},{mode:"value",reference:{pfas:0}},{mode:"value",reference:{pfas:Infinity}}])A.throws(()=>engine.compileScene(input,{symbolScale}));
 const p=engine.compileScene({width:1,height:1,cells:[{x:0,y:0,pollutants:{pfas:2,metaux:10}}]},{symbolScale:{mode:"value",reference:{pfas:10,metaux:10}},labels:true});
 const s=symbols(p);A.ok(Math.abs(s.find(d=>d.category==="pfas").scale-.73*.4)<1e-12);A.equal(s.find(d=>d.category==="metaux").scale,.73);
});
test("reduced motion is static for pulse and ambient and removes fade duration",()=>{
 const saved=globalThis.matchMedia;let reduce=false;globalThis.matchMedia=()=>({matches:reduce});
 try{
  const f=createEffects(builtInCatalog,assets),d={pulse:true,alpha:.9,x:0,y:0,scale:1};
  A.notEqual(f.motion(d,0).alpha,f.motion(d,650).alpha);
  reduce=true;A.deepEqual(f.motion(d,650),{alpha:.9,dx:0,dy:0});
  A.equal(f.duration({lodTransitionMs:200}),0);
  const p={draws:[{sprite:"symbol/pfas",category:"pfas",scale:1,x:0,y:0}]};
  A.equal(f.decorate(p,{ambientEffects:true}),p);reduce=false;A.equal(f.decorate(p,{ambientEffects:true}).draws.length,2);
 }finally{if(saved===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=saved;}
});
test("frame image uses exact resolved rectangle and nearest-neighbor Canvas 2D without Pixi",async()=>{
 const saved={Image:globalThis.Image,document:globalThis.document};const calls=[],ctx={imageSmoothingEnabled:true,drawImage(...a){calls.push(a);}};
 let size=[64,32],last;
 globalThis.Image=class {set src(s){last=this;this.url=s;this.naturalWidth=size[0];this.naturalHeight=size[1];queueMicrotask(()=>this.onload());}};
 globalThis.document={createElement(tag){A.equal(tag,"canvas");return {getContext(kind){A.equal(kind,"2d");return ctx;}};}};
 const pack={version:1,pages:[{src:"https://example.com/art.png",width:64,height:32}],families:{objects:{carrot:"plantes"}},frames:{"agent/carrot":{page:0,x:32,y:0,width:32,height:32,anchor:{x:16,y:24}}}};
 try{
  const canvas=await renderFrame("agent/carrot",{assetPack:pack,scale:2});
  A.equal(canvas.width,64);A.equal(canvas.height,64);A.equal(ctx.imageSmoothingEnabled,false);A.equal(last.crossOrigin,"anonymous");A.deepEqual(calls[0].slice(1),[32,0,32,32,0,0,64,64]);
  await A.rejects(renderFrame("missing",{assetPack:pack}),/Missing/);await A.rejects(renderFrame("agent/carrot",{assetPack:pack,scale:9}),/scale/);
  size=[1,1];await A.rejects(renderFrame("agent/carrot",{assetPack:pack}),/dimensions/);
  const f=assets.resolve("symbol/pfas");size=[f.x+f.width,f.y+f.height];await renderFrame("symbol/pfas");A.deepEqual(calls.at(-1).slice(1),[f.x,f.y,f.width,f.height,0,0,f.width,f.height]);
 }finally{for(const [k,v] of Object.entries(saved)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
