const {test}=require("node:test");
const A=require("node:assert/strict");
const {defineAssetPack,defineCatalog,inspectScene,inspectAssetFrame,builtInCatalog}=require("../dist");
const {createAssets}=require("../dist/assets.js");
const createScene=require("../dist/internal/scene.js"),createEffects=require("../dist/internal/effects.js"),createLOD=require("../dist/internal/lod.js"),createSpatial=require("../dist/internal/spatial.js");
const make=(density=2)=>{
 const frames={};
 for(let mask=0;mask<16;mask++)frames["material/sample/"+mask]={page:0,x:0,y:0,width:64*density,height:32*density,anchor:{x:32*density,y:16*density},density};
 for(const face of ["x","y"])frames["material-side/sample/"+face]={page:0,x:0,y:0,width:64*density,height:47*density,anchor:{x:32*density,y:16*density},density};
 return {version:1,pages:[{src:"./sample.png",width:64*density,height:47*density}],frames};
};
const input={...builtInCatalog,layers:{...builtInCatalog.layers,pfas:{...builtInCatalog.layers.pfas,material:"sample",materialSides:true}}};
const side=p=>p.draws.filter(d=>d.sprite?.startsWith("material-side/"));
function context(density=2,sides=true){
 const pack=defineAssetPack(make(density)),catalog=defineCatalog({...input,layers:{...input.layers,pfas:{...input.layers.pfas,materialSides:sides}}},pack);
 const a=createAssets(pack),s=createScene(catalog,a),f=createEffects(catalog,a),l=createLOD(s,f),spatial=createSpatial(a);
 return {pack,catalog,s,l,spatial};
}
test("optional face slots validate geometry and require both explicit resources",()=>{
 const pack=make();
 const f=inspectAssetFrame("material-side/sample/x",pack);
 A.equal(f.width/f.density,64);A.equal(f.height/f.density,47);
 for(const name of ["material-side/sample/z","material-side/sample/0","material-side/../x"]){
  const p=make();p.frames[name]=p.frames["material-side/sample/x"];A.throws(()=>defineAssetPack(p),/Unknown frame slot/);
 }
 const p=make();p.frames["material-side/sample/x"].height=92;A.throws(()=>defineAssetPack(p),/side geometry/);
 delete pack.frames["material-side/sample/y"];A.throws(()=>defineCatalog(input,pack),/Missing material side frame/);
 const c=structuredClone(input);delete c.layers.pfas.material;A.throws(()=>defineCatalog(c,make()),/require material/);
 c.layers.pfas.materialSides="yes";A.throws(()=>defineCatalog(c,make()),/sides flag/);
});
test("faces depend on absent terrain, never on a clean adjacent cell or diagonals",()=>{
 const c=context(),o={surfaceTint:"material",pollutionStyle:"map",tintOpacity:1};
 for(let mask=0;mask<4;mask++){
  const shape=["1"+(mask&1?"1":"0"),(mask&2?"1":"0")+"1"];
  const scene={shape,cells:[{x:0,y:0,pollutants:{pfas:3},decoration:"none"}]};
  const actual=side(c.s.compileScene(scene,o)).map(d=>d.sprite);
  A.deepEqual(actual,[...(!(mask&1)?["material-side/sample/x"]:[]),...(!(mask&2)?["material-side/sample/y"]:[])]);
 }
 const solid={width:2,height:2,cells:[{x:0,y:0,pollutants:{pfas:1}},{x:1,y:0,pollutants:{metaux:1}}]};
 A.deepEqual(side(c.s.compileScene(solid,o)),[]);
});
test("faces keep exact geometry and local opacity across densities, styles and LODs",()=>{
 const scene={shape:["111","101"],cells:[{x:0,y:0,pollutants:{pfas:4}},{x:1,y:0,pollutants:{pfas:2}},{x:2,y:0,pollutants:{pfas:8}},{x:2,y:1,pollutants:{pfas:6},agents:["plantes"]}]};
 const saved=structuredClone(scene);
 const expected=[[1,0,"y"],[2,0,"x"],[2,1,"x"],[2,1,"y"]];
 const contexts=[1,2,4].map(d=>context(d));
 for(const style of ["zones","map","stacks"]){
  const o={surfaceTint:"material",pollutionStyle:style,tintOpacity:.8,tintReferences:{pfas:10},tintFloor:0,labels:false};
  for(let level=0;level<4;level++){
   let first;
   for(const c of contexts){
    const base=c.l.prepare(c.s.compileScene(scene,o)),p=c.l.compile(base,level,o),ds=side(p);
    A.deepEqual(ds.map(d=>[d.cellX,d.cellY,d.sprite.split("/").at(-1)]),expected);
    for(const d of ds){
     const hit=p.hitIndex.get(d.cellX+","+d.cellY);
     A.ok(Math.abs(d.alpha-.8*hit.pollutants.pfas/10)<1e-12);A.equal(d.tint,undefined);A.equal(d.visualOnly,true);
     A.deepEqual(c.spatial.bounds(d),[d.x-32,d.y-16,d.x+32,d.y+31]);
    }
    const result={draws:p.draws,hits:p.hits,groups:p.groups,boxes:p.draws.map(d=>c.spatial.bounds(d))};
    if(first)A.deepEqual(result,first);else first=result;
   }
  }
  const c=contexts[0];
  A.equal(side(c.s.compileScene(scene,{...o,pollutantFilter:[]})).length,0);
  A.equal(side(c.s.compileScene(scene,{...o,tintOpacity:0})).length,0);
  const old=context(1,false);
  for(const mode of [undefined,"off","blend","segments"])A.deepEqual(c.s.compileScene(scene,{...o,surfaceTint:mode}),old.s.compileScene(scene,{...o,surfaceTint:mode}));
  const plain=old.s.compileScene(scene,o),withFaces=c.s.compileScene(scene,o);
  A.deepEqual(withFaces.draws.filter(d=>!d.sprite?.startsWith("material-side/")),plain.draws);
  const cleaned=structuredClone(scene);cleaned.cells[1].pollutants.pfas=0;
  A.equal(side(c.s.compileScene(cleaned,o)).some(d=>d.cellX===1&&d.cellY===0),false);
 }
 A.deepEqual(scene,saved);
 const c=contexts[0],pub={...scene,cells:scene.cells.map(({pollutants,agents,...rest})=>({...rest,layers:pollutants,objects:agents??[]}))};
 A.deepEqual(inspectScene(pub,{surfaceTint:"material"},c.catalog,c.pack),inspectScene(pub,{},c.catalog,c.pack));
});
