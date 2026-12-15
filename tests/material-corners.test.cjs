const {test}=require("node:test");
const A=require("node:assert/strict");
const {defineAssetPack,defineCatalog,builtInCatalog,inspectScene}=require("../dist");
const {createAssets,materialMasks,validMaterialMask}=require("../dist/assets.js");
const createScene=require("../dist/internal/scene.js"),createEffects=require("../dist/internal/effects.js"),createLOD=require("../dist/internal/lod.js"),createSpatial=require("../dist/internal/spatial.js");
const orth=[[-1,0],[1,0],[0,-1],[0,1]],diag=[[-1,-1],[1,-1],[1,1],[-1,1]],requirements=[[0,2],[1,2],[1,3],[0,3]];
const neighbors=[...orth,...diag];
function expected(bits){
 let m=bits&15;
 for(let i=0;i<4;i++)if((bits&(16<<i))&&requirements[i].every(j=>bits&(1<<j)))m|=16<<i;
 return m;
}
const all=[...new Set(Array.from({length:256},(_,i)=>expected(i)))].sort((a,b)=>a-b);
function context(corners=true,density=2,side=true){
 const w=64*density,h=32*density,frames={};
 for(const m of all)frames["material/sample/"+m]={page:0,x:0,y:0,width:w,height:h,anchor:{x:32*density,y:16*density},density};
 for(const face of ["x","y"])frames["material-side/sample/"+face]={page:0,x:0,y:0,width:w,height:47*density,anchor:{x:32*density,y:16*density},density};
 const raw={version:1,pages:[{src:"./fixture.png",width:w,height:47*density}],frames};
 const input={...builtInCatalog,layers:{...builtInCatalog.layers,pfas:{...builtInCatalog.layers.pfas,material:"sample",materialCorners:corners,materialSides:side}}};
 const pack=defineAssetPack(raw),catalog=defineCatalog(input,pack),a=createAssets(pack),s=createScene(catalog,a),e=createEffects(catalog,a),l=createLOD(s,e),spatial=createSpatial(a);
 return {raw,input,pack,catalog,s,l,spatial};
}
const material=p=>p.draws.filter(d=>d.sprite?.startsWith("material/"));
test("47 canonical slots only; corner mode requires complete pack",()=>{
 A.equal(all.length,47);A.deepEqual(materialMasks,all);
 for(let m=0;m<256;m++)A.equal(validMaterialMask(m),all.includes(m));
 const {raw,input}=context();
 const legacy=structuredClone(raw);for(const n of Object.keys(legacy.frames))if(n.startsWith("material/")&&+n.split("/").at(-1)>15)delete legacy.frames[n];
 A.throws(()=>defineCatalog(input,legacy),/Missing material frame/);
 const plain=structuredClone(input);delete plain.layers.pfas.materialCorners;
 A.doesNotThrow(()=>defineCatalog(plain,legacy));
 const bad=structuredClone(input);bad.layers.pfas.materialCorners=1;A.throws(()=>defineCatalog(bad,raw),/corners flag/);
 delete bad.layers.pfas.material;bad.layers.pfas.materialCorners=true;A.throws(()=>defineCatalog(bad,raw),/require material/);
 for(const m of ["16","256","005","2550"]){const p=structuredClone(raw);p.frames["material/sample/"+m]=p.frames["material/sample/0"];A.throws(()=>defineAssetPack(p),/Unknown frame slot/);}
});
test("all 256 neighborhoods select canonical masks; old packs select only 4 bits",()=>{
 const c=context(),old=context(false),seen=new Set(),opts={pollutionStyle:"map",surfaceTint:"material",pollutantFilter:["pfas"]};
 for(let bits=0;bits<256;bits++){
  const cells=[{x:1,y:1,pollutants:{pfas:2}}];
  neighbors.forEach(([dx,dy],i)=>cells.push({x:1+dx,y:1+dy,pollutants:{pfas:bits&(1<<i)?1:0,metaux:3}}));
  const scene={width:3,height:3,cells},p=c.s.compileScene(scene,opts);
  const mid=material(p).find(d=>d.cellX===1&&d.cellY===1),mask=+mid.sprite.split("/").at(-1);
  A.equal(mask,expected(bits));seen.add(mask);
  const oldMid=material(old.s.compileScene(scene,opts)).find(d=>d.cellX===1&&d.cellY===1);
  A.equal(oldMid.sprite,"material/sample/"+(bits&15));
  A.equal(material(p).length,1+neighbors.filter((_,i)=>bits&(1<<i)).length);
 }
 A.equal(seen.size,47);
});
test("four-cell junction closes only when all four same-layer cells remain present; no hole spill",()=>{
 const c=context(),o={pollutionStyle:"map",surfaceTint:"material",tintOpacity:1};
 const solid={width:2,height:2,cells:Array.from({length:4},(_,i)=>({x:i%2,y:Math.floor(i/2),pollutants:{pfas:3}}))};
 const get=(scene)=>Object.fromEntries(material(c.s.compileScene(scene,o)).map(d=>[d.cellX+","+d.cellY,+d.sprite.split("/").at(-1)]));
 A.deepEqual(get(solid),{"0,0":74,"1,0":137,"0,1":38,"1,1":21});
 const clean=structuredClone(solid);clean.cells[3].pollutants={metaux:8};
 A.deepEqual(get(clean),{"0,0":10,"1,0":1,"0,1":4});
 const hole={shape:["11","10"],cells:solid.cells.slice(0,3)};
 A.deepEqual(get(hole),get(clean));
});
test("corners preserve exact data, single surface draw and geometry across styles, filters, densities and LODs",()=>{
 const scene={shape:["1110","1111","1011"],cells:[{x:0,y:0,pollutants:{pfas:2}},{x:1,y:0,pollutants:{pfas:3}},{x:0,y:1,pollutants:{pfas:4}},{x:1,y:1,pollutants:{pfas:5}},{x:2,y:1,pollutants:{pfas:7}},{x:2,y:2,pollutants:{pfas:9}}]};
 const saved=structuredClone(scene),contexts=[1,2,4].map(d=>context(true,d));
 for(const style of ["zones","stacks","map"])for(const filter of [undefined,["pfas"],[]]){
  const opts={pollutionStyle:style,surfaceTint:"material",pollutantFilter:filter,tintOpacity:1,labels:false};
  for(let level=0;level<4;level++){
   let first;
   for(const c of contexts){
    const p=c.l.compile(c.l.prepare(c.s.compileScene(scene,opts)),level,opts),ds=material(p);
    A.equal(ds.length,filter?.length===0?0:6);
    for(const d of ds){
     A.ok(p.hitIndex.get(d.cellX+","+d.cellY).pollutants.pfas>0);
     A.deepEqual(c.spatial.bounds(d),[d.x-32,d.y-16,d.x+32,d.y+16]);
    }
    const result={draws:p.draws,hits:p.hits,groups:p.groups,boxes:p.draws.map(d=>c.spatial.bounds(d))};
    if(first)A.deepEqual(result,first);else first=result;
   }
  }
 }
 A.deepEqual(scene,saved);
 const c=contexts[0],pub={...scene,cells:scene.cells.map(({pollutants,...x})=>({...x,layers:pollutants}))};
 A.deepEqual(inspectScene(pub,{surfaceTint:"material"},c.catalog,c.pack),inspectScene(pub,{},c.catalog,c.pack));
});
