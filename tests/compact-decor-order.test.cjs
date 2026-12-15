const {test}=require("node:test");
const A=require("node:assert/strict");
const {defineAssetPack,defineCatalog,builtInCatalog,inspectScene}=require("../dist");
const {createAssets}=require("../dist/assets.js");
const createScene=require("../dist/internal/scene.js"),createEffects=require("../dist/internal/effects.js"),createLOD=require("../dist/internal/lod.js");
const frames={};
for(let mask=0;mask<16;mask++)frames["material/sample/"+mask]={page:0,x:0,y:0,width:128,height:64,anchor:{x:64,y:32},density:2};
for(const face of ["x","y"])frames["material-side/sample/"+face]={page:0,x:0,y:0,width:128,height:94,anchor:{x:64,y:32},density:2};
const pack=defineAssetPack({version:1,pages:[{src:"./fixture.png",width:128,height:94}],frames});
const catalog=defineCatalog({...builtInCatalog,layers:{...builtInCatalog.layers,pfas:{...builtInCatalog.layers.pfas,material:"sample",materialSides:true}}},pack);
const a=createAssets(pack),s=createScene(catalog,a),e=createEffects(catalog,a),l=createLOD(s,e);
const isCompact=d=>d.sprite?.startsWith("decor/")&&d.sprite.endsWith("/1");
const isLayer=d=>/^(material(-side)?|symbol|stack)\//.test(d.sprite??"");
const make=(decoration="compact")=>({width:8,height:8,biome:"sol",cells:Array.from({length:64},(_,i)=>({x:i%8,y:Math.floor(i/8),decoration,pollutants:{pfas:i%2===0||i===63?4:0}}))});
function plan(scene,opts,level){return l.compile(l.prepare(s.compileScene(scene,opts)),level,opts);}
test("compact decals precede materials, exposed faces and layer markers at all LODs",()=>{
 const scene=make(),saved=structuredClone(scene);
 for(const style of ["zones","stacks"])for(const mode of ["material","off","blend","segments"]){
  const opts={pollutionStyle:style,surfaceTint:mode,labels:false,tintOpacity:1};
  for(let level=0;level<4;level++){
   const p=plan(scene,opts,level),ds=p.draws.filter(isCompact),first=p.draws.findIndex(isLayer);
   A.ok(ds.length>0&&first>=0);A.ok(p.draws.findLastIndex(isCompact)<first,style+" "+mode+" LOD "+level);
   A.ok(ds.every(d=>d.scale===1));
   for(const d of ds)A.ok(p.hitIndex.has(d.cellX+","+d.cellY));
   if(mode==="material"){A.ok(p.draws.some(d=>d.sprite?.startsWith("material-side/")));A.ok(p.draws.some(d=>d.sprite?.startsWith("material/")));}
   A.equal(p.hits.length,64);
  }
 }
 A.deepEqual(scene,saved);
});
test("map and none suppress decor, full objects remain distinct, auto compact obeys ordering",()=>{
 const opts={pollutionStyle:"zones",surfaceTint:"material",labels:false};
 for(let level=0;level<4;level++){
  A.equal(plan(make("none"),opts,level).draws.filter(isCompact).length,0);
  A.equal(plan(make(),{...opts,pollutionStyle:"map"},level).draws.filter(d=>d.sprite?.startsWith("decor/")).length,0);
  const full=plan(make("full"),opts,level);A.ok(full.draws.some(d=>d.sprite?.startsWith("decor/")&&d.sprite.endsWith("/0")));A.equal(full.draws.filter(isCompact).length,0);
  const auto=plan(make("auto"),opts,level),i=auto.draws.findIndex(isLayer);
  A.ok(i>=0);A.ok(auto.draws.every((d,n)=>!isCompact(d)||n<i));
 }
});
test("moving compact decor does not alter material commands or logical scene",()=>{
 const scene=make(),opts={pollutionStyle:"zones",surfaceTint:"material",labels:false};
 for(let level=0;level<4;level++){
  const p=plan(scene,opts,level),none=plan(make("none"),opts,level);
  A.deepEqual(p.draws.filter(isLayer),none.draws.filter(isLayer));
  A.deepEqual(p.hits,none.hits);A.deepEqual(p.groups,none.groups);
 }
 const pub={...scene,cells:scene.cells.map(({pollutants,...c})=>({...c,layers:pollutants}))};
 A.deepEqual(inspectScene(pub,{surfaceTint:"material"},catalog,pack),inspectScene(pub,{},catalog,pack));
});
