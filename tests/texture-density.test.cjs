const {test}=require("node:test");
const A=require("node:assert/strict");
const {defineAssetPack,inspectAssetFrame,inspectScene,builtInCatalog,renderFrame}=require("../dist");
const {createAssets}=require("../dist/assets.js");
const createScene=require("../dist/internal/scene.js");
const createEffects=require("../dist/internal/effects.js");
const createLOD=require("../dist/internal/lod.js");
const createSpatial=require("../dist/internal/spatial.js");
const {Camera}=require("../dist/internal/camera.js");
const frame=(density,page=0,x=0)=>({page,x,y:0,width:48*density,height:32*density,anchor:{x:24*density,y:19*density},density});
const pack=(density)=>({version:1,pages:[{src:"./art.png",width:192,height:128}],frames:Object.fromEntries(["symbol/pfas","symbol/pfas/1","symbol/pfas/2"].map(n=>[n,frame(density)]))});
test("physical rectangles, anchors and density are validated and isolated per frame",()=>{
 const mixed=pack(4);mixed.frames["symbol/pfas/1"]=frame(2,0,96);mixed.frames["symbol/pfas/2"]={...frame(1),x:144};
 const validated=defineAssetPack(mixed);
 for(const [name,expected] of Object.entries(mixed.frames)){
  const got=inspectAssetFrame(name,validated);A.equal(got.density,expected.density);A.deepEqual(got.anchor,expected.anchor);
  A.equal(got.x,expected.x);A.equal(got.width/ got.density,48);A.equal(got.height/got.density,32);
 }
 mixed.frames["symbol/pfas"].anchor.x=0;A.equal(inspectAssetFrame("symbol/pfas",validated).anchor.x,96);
 const reference=inspectAssetFrame("symbol/metaux",validated);A.equal(reference.density,undefined);A.equal(reference.source,"reference");
 const legacy=pack(1);delete legacy.frames["symbol/pfas"].density;A.equal(inspectAssetFrame("symbol/pfas",legacy).density,undefined);
 for(const density of [0,3,8,1.5,"2",null,NaN]){const p=pack(1);p.frames["symbol/pfas"].density=density;A.throws(()=>defineAssetPack(p),/density/);}
 for(const key of ["width","height","anchor.x","anchor.y"]){const p=pack(4),f=p.frames["symbol/pfas"];if(key.startsWith("anchor."))f.anchor[key.slice(7)]--;else f[key]--;A.throws(()=>defineAssetPack(p),/divisible/);}
});
test("density preserves data, LOD draw plans, spatial boxes and visible indices",()=>{
 const legacy={shape:["1110","1011","1111"],cells:[{x:0,y:0,pollutants:{pfas:2}},{x:1,y:0,pollutants:{pfas:9,metaux:3}},{x:2,y:2,pollutants:{pfas:12},agents:["plantes"]}]};
 const publicScene={...legacy,cells:legacy.cells.map(({pollutants,agents,...rest})=>({...rest,layers:pollutants,objects:agents??[]}))};
 const options={pollutionStyle:"zones",labels:false,symbolScale:{mode:"value",reference:{pfas:12}},surfaceTint:"off"};
 function plans(density){
  const assets=createAssets(defineAssetPack(pack(density))),s=createScene(builtInCatalog,assets),f=createEffects(builtInCatalog,assets),l=createLOD(s,f),spatial=createSpatial(assets);
  const base=l.prepare(s.compileScene(legacy,options));
  return Array.from({length:4},(_,level)=>{
   const plan=l.compile(base,level,options),c=new Camera();c.resize(180,110);c.setWorld(plan.width,plan.height);
   const boxes=plan.draws.map(d=>spatial.bounds(d)),visible=[];
   for(const scale of [.3,1,2.4]){c.set({scale,x:0,y:0});for(const [x,y] of [[0,0],[plan.width/2,plan.height/2],[plan.width,plan.height]]){c.centerOn(x,y);visible.push(spatial.query(plan,c,true));}}
   return {draws:plan.draws,boxes,visible,hits:plan.hits,width:plan.width,height:plan.height,groups:plan.groups};
  });
 }
 const original=structuredClone(publicScene),baseline=plans(1),inspection=inspectScene(publicScene,{},builtInCatalog,pack(1));
 A.ok(baseline[0].draws.some(d=>d.sprite?.startsWith("symbol/pfas")));
 for(const density of [2,4]){A.deepEqual(plans(density),baseline);A.deepEqual(inspectScene(publicScene,{},builtInCatalog,pack(density)),inspection);}
 A.deepEqual(publicScene,original);
});
test("renderFrame extracts physical pixels, not logical dimensions",async()=>{
 const saved={Image:globalThis.Image,document:globalThis.document},calls=[];
 globalThis.Image=class{set src(_){this.naturalWidth=192;this.naturalHeight=128;queueMicrotask(()=>this.onload());}};
 globalThis.document={createElement(){return {getContext(){return {drawImage(...a){calls.push(a);}};}};}};
 try{const c=await renderFrame("symbol/pfas",{assetPack:pack(4)});A.equal(c.width,192);A.equal(c.height,128);A.deepEqual(calls[0].slice(1),[0,0,192,128,0,0,192,128]);}
 finally{for(const [k,v] of Object.entries(saved)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
