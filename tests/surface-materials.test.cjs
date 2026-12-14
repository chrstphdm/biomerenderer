const {test}=require("node:test");
const A=require("node:assert/strict");
const {defineAssetPack,defineCatalog,inspectAssetFrame,inspectScene,builtInCatalog}=require("../dist");
const {createAssets}=require("../dist/assets.js");
const createScene=require("../dist/internal/scene.js"),createEffects=require("../dist/internal/effects.js"),createLOD=require("../dist/internal/lod.js"),createSpatial=require("../dist/internal/spatial.js");
const density=2;
const frames={};
for(const material of ["sample-a","sample-b"])for(let mask=0;mask<16;mask++)frames["material/"+material+"/"+mask]={page:0,x:mask*128,y:material==="sample-a"?0:64,width:128,height:64,anchor:{x:64,y:32},density};
const raw={version:1,pages:[{src:"./materials.png",width:2048,height:128}],frames};
const pack=defineAssetPack(raw);
const inputCatalog={...builtInCatalog,layers:{...builtInCatalog.layers,pfas:{...builtInCatalog.layers.pfas,material:"sample-a"},metaux:{...builtInCatalog.layers.metaux,material:"sample-b"}}};
const catalog=defineCatalog(inputCatalog,pack),assets=createAssets(pack),scene=createScene(catalog,assets),effects=createEffects(catalog,assets),lod=createLOD(scene,effects),spatial=createSpatial(assets);
const material=p=>p.draws.filter(d=>d.sprite?.startsWith("material/"));
const neighbors=[[-1,0],[1,0],[0,-1],[0,1]];
test("material slots are explicit, complete and constrained to logical tile geometry",()=>{
 A.equal(catalog.layers.pfas.material,"sample-a");A.equal(builtInCatalog.layers.pfas.material,undefined);
 const f=inspectAssetFrame("material/sample-a/15",pack);A.equal(f.source,"external");A.equal(f.width/f.density,64);A.equal(f.anchor.x/f.density,32);
 for(const bad of ["material/sample-a/16","material/sample-a/01","material/sample-a/-1","material/sample-a","material/../0"]){
  const p=structuredClone(raw);p.frames[bad]=p.frames["material/sample-a/0"];A.throws(()=>defineAssetPack(p),/Unknown frame slot/);
 }
 for(const [key,value] of [["width",126],["height",62],["anchor",{x:62,y:32}]]){
  const p=structuredClone(raw);p.frames["material/sample-a/0"][key]=value;A.throws(()=>defineAssetPack(p),/material geometry/);
 }
 const missing=structuredClone(raw);delete missing.frames["material/sample-a/15"];A.throws(()=>defineCatalog(inputCatalog,missing),/Missing material frame/);
 for(const value of [null,2,"../x","constructor"]){const c=structuredClone(inputCatalog);c.layers.pfas.material=value;A.throws(()=>defineCatalog(c,pack));}
 const clone=structuredClone(inputCatalog),snapshot=defineCatalog(clone,pack);clone.layers.pfas.material="sample-b";A.equal(snapshot.layers.pfas.material,"sample-a");
});
test("all sixteen neighbor masks, reciprocal edges, no diagonal or clean-cell spill",()=>{
 for(let mask=0;mask<16;mask++){
  const cells=[{x:1,y:1,pollutants:{pfas:2}}];
  for(let i=0;i<4;i++){const [dx,dy]=neighbors[i];cells.push({x:1+dx,y:1+dy,pollutants:{pfas:mask&(1<<i)?1:0,metaux:3}});}
  cells.push({x:0,y:0,pollutants:{pfas:5}});
  const plan=scene.compileScene({width:3,height:3,cells},{pollutionStyle:"map",surfaceTint:"material",pollutantFilter:["pfas"]});
  const draws=material(plan),central=draws.find(d=>d.cellX===1&&d.cellY===1);
  A.equal(central.sprite,"material/sample-a/"+mask);
  A.equal(draws.length,2+neighbors.filter((_,i)=>mask&(1<<i)).length);
  for(const d of draws){
   const h=plan.hitIndex.get(d.cellX+","+d.cellY);A.ok(h.pollutants.pfas>0);A.equal(d.tint,undefined);A.equal(d.visualOnly,true);
   const m=+d.sprite.split("/").at(-1);
   neighbors.forEach(([dx,dy],i)=>{if(m&(1<<i)){const other=draws.find(q=>q.cellX===d.cellX+dx&&q.cellY===d.cellY+dy);A.ok(other);A.ok(+other.sprite.split("/").at(-1)&(1<<(i^1)));}});
  }
 }
});
const legacy={shape:["1110","1011","1111"],cells:[{x:0,y:0,pollutants:{pfas:2,metaux:5},decoration:"none"},{x:1,y:0,pollutants:{pfas:8},decoration:"none"},{x:2,y:0,pollutants:{pfas:0,metaux:1},decoration:"none"},{x:0,y:1,pollutants:{pfas:4},decoration:"none"},{x:2,y:1,pollutants:{solvants:4},agents:["plantes"]},{x:3,y:2,pollutants:{pfas:12},decoration:"none"}]};
test("material coverage, ordering, opacity and exact data at every LOD and style",()=>{
 const copy=structuredClone(legacy);
 const opts={surfaceTint:"material",tintOpacity:.8,tintFloor:.2,tintReferences:{pfas:10},labels:false};
 for(const style of ["zones","map","stacks"]){
  const o={...opts,pollutionStyle:style},base=lod.prepare(scene.compileScene(legacy,o)),expected=material(base);
  A.equal(expected.length,6);A.deepEqual(expected.filter(d=>d.cellX===0&&d.cellY===0).map(d=>d.category),["metaux","pfas"]);
  A.ok(Math.abs(expected.find(d=>d.cellX===0&&d.cellY===0&&d.category==="pfas").alpha-.288)<1e-12);
  for(let level=0;level<4;level++){
   const p=lod.compile(base,level,o);A.deepEqual(material(p),expected);A.deepEqual(p.hits,base.hits);
   A.ok(p.draws.every(d=>!d.sprite?.startsWith("zone/")&&!d.sprite?.startsWith("tint/")));
   for(const d of material(p)){
    const h=p.hitIndex.get(d.cellX+","+d.cellY);A.ok(h&&h.pollutants[d.category]>0);
    A.deepEqual(spatial.bounds(d),[h.cx-32,h.cy-16,h.cx+32,h.cy+16]);
   }
   const first=p.draws.findIndex(d=>d.sprite?.startsWith("material/")),last=p.draws.findLastIndex(d=>d.sprite?.startsWith("ground/")||d.sprite?.startsWith("transition/"));
   A.ok(first>last);
  }
  for(const extra of [{tintOpacity:0},{pollutantFilter:[]}])A.equal(material(scene.compileScene(legacy,{...o,...extra})).length,0);
  const filtered=scene.compileScene(legacy,{...o,pollutantFilter:["metaux"]});A.equal(material(filtered).length,2);
 }
 A.deepEqual(legacy,copy);
 const pub={...legacy,cells:legacy.cells.map(({pollutants,agents,...rest})=>({...rest,layers:pollutants,objects:agents??[]}))};
 A.deepEqual(inspectScene(pub,{surfaceTint:"material"},catalog,pack),inspectScene(pub,{},catalog,pack));
});
test("existing styles stay identical and removing a value closes the adjacent material edge",()=>{
 const legacyCompiler=createScene(builtInCatalog,createAssets(defineAssetPack()));
 for(const mode of [undefined,"off","blend","segments"])for(const style of ["zones","map","stacks"]){
  const opts={surfaceTint:mode,pollutionStyle:style};
  A.deepEqual(scene.compileScene(legacy,opts),legacyCompiler.compileScene(legacy,opts));
 }
 const input={width:2,height:1,cells:[{x:0,y:0,pollutants:{pfas:1}},{x:1,y:0,pollutants:{pfas:1}}]};
 const o={surfaceTint:"material",pollutionStyle:"map"};
 A.deepEqual(material(scene.compileScene(input,o)).map(d=>d.sprite),["material/sample-a/2","material/sample-a/1"]);
 input.cells[1].pollutants.pfas=0;A.deepEqual(material(scene.compileScene(input,o)).map(d=>d.sprite),["material/sample-a/0"]);
});
