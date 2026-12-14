const { test } = require("node:test");
const assert = require("node:assert/strict");
const { inspectScene, defineCatalog, builtInCatalog } = require("../dist/index.js");
const createScene = require("../dist/internal/scene.js");
const createLOD = require("../dist/internal/lod.js");
const createEffects = require("../dist/internal/effects.js");
const atlas = require("../dist/internal/atlas.js");
const legacy = require("../prototype/scene.js");
const oldLOD = require("../prototype/lod.js");
const oldEffects = require("../prototype/effects.js");
const make = () => ({
  defaultBiome:"counter",
  biomes:{counter:{label:"Counter",sprite:"sol"},table:{label:"Table",sprite:"sol"},garden:{label:"Garden",sprite:"prairie"}},
  layers:{sauce:{label:"Sauce",sprite:"solvants",color:"#b83224"},dough:{label:"Dough",sprite:"solvants",color:"#e5bf86"},foam:{label:"Foam",sprite:"pfas",color:"#fafafa",ambient:true}},
  objects:{ingredient:{label:"Ingredient",sprite:"plantes"},tool:{label:"Tool",sprite:"plantes"}},
});
const scene = {shape:["110","111"],regions:[{x:1,y:0,width:1,height:2,biome:"table"}],cells:[
  {x:0,y:0,layers:{sauce:9007199254740991,dough:7},objects:["ingredient","tool"]},
  {x:1,y:0,layers:{sauce:1,foam:3}}, {x:1,y:1,biome:"garden",layers:{dough:11}},
]};
const internal = (catalog) => { const s = createScene(catalog), f=createEffects(catalog);return {s,f,l:createLOD(s,f)}; };
const legacyScene = {...scene,cells:scene.cells.map(({layers,objects,...rest})=>({...rest,pollutants:layers,agents:objects}))};
test("custom logical ids, shared sprite, original values and filters",()=>{
 const c=defineCatalog(make()), before=structuredClone(scene);
 const view=inspectScene(scene,{layerFilter:["dough"]},c);
 assert.equal(view.activeCells,5);assert.equal(view.label,"Counter");
 assert.equal(view.cells.find(x=>x.x===1&&x.y===0).biome,"table");
 const cell=view.cells.find(x=>x.x===0&&x.y===0);
 assert.deepEqual(cell.layers,{sauce:9007199254740991,dough:7});assert.deepEqual(cell.objects,["ingredient","tool"]);
 assert.deepEqual(scene,before);
 const {s}=internal(c);const plan=s.compileScene(legacyScene,{pollutantFilter:["dough"]});
 assert.ok(plan.draws.some(d=>d.category==="dough"&&d.tint==="#e5bf86"));
 assert.ok(!plan.draws.some(d=>d.category==="sauce"));
 assert.ok(plan.draws.some(d=>d.category==="dough"&&d.sprite.startsWith("symbol/solvants")));
 assert.ok(!plan.draws.some(d=>d.sprite?.startsWith("transition/sol/sol/")));
});
test("LOD preserves separate IDs and exact additive totals even when art is shared",()=>{
 const {s,l,f}=internal(defineCatalog(make()));
 for(const style of ["zones","stacks","map"]){
   const options={pollutionStyle:style,lodAggregate:"sum",ambientEffects:true,labels:true};
   const base=l.prepare(s.compileScene(legacyScene,options));
   for(const level of [0,1,2,3]){
     const p=f.decorate(l.compile(base,level,options),options);
     for(const d of p.draws)if(d.sprite)assert.ok(atlas.frames[d.sprite],d.sprite);
     if(level>0){const group=p.groupByCell.get("0,0");assert.equal(group.categories.sauce.total,"9007199254740992");assert.equal(group.categories.dough.total,"18");assert.equal(group.agentCounts.ingredient,1);assert.equal(group.agentCounts.tool,1);}
   }
 }
});
test("catalogue snapshots are immutable and instances remain independent",()=>{
 const first=make(), c=defineCatalog(first);first.layers.sauce.color="#111111";
 assert.equal(c.layers.sauce.color,"#b83224");assert.ok(Object.isFrozen(c.layers.sauce));
 const a=internal(c).s,b=internal(defineCatalog(first)).s;
 const tint=s=>s.compileScene(legacyScene).draws.find(d=>d.category==="sauce"&&d.tint).tint;
 assert.equal(tint(a),"#b83224");assert.equal(tint(b),"#111111");assert.equal(tint(a),"#b83224");
});
test("catalogue rejects invalid IDs, sprites, effects, colors and size limits",()=>{
 const invalid=[c=>c.defaultBiome="missing",c=>c.layers.sauce.sprite="missing",c=>c.layers.sauce.color="red",c=>c.layers.sauce.ambient=true,c=>c.biomes.constructor={label:"x",sprite:"sol"},c=>{for(let i=0;i<4;i++)c.layers["x"+i]={label:"x",sprite:"pfas",color:"#ffffff"};}];
 for(const mutate of invalid){const c=make();mutate(c);assert.throws(()=>defineCatalog(c));}
 assert.throws(()=>inspectScene(scene,{layerFilter:["missing"]},defineCatalog(make())));
});
test("default draw plans are identical to the validated reference at every LOD",()=>{
 const {s,l,f}=internal(builtInCatalog);
 const reference={width:4,height:3,seed:42,regions:[{x:2,y:0,width:2,height:3,biome:"lac"}],cells:[{x:0,y:0,pollutants:{metaux:2,pfas:3},agents:["plantes"]},{x:1,y:0,pollutants:{metaux:4}},{x:2,y:1,pollutants:{solvants:5,hydrocarbures:2}}]};
 for(const pollutionStyle of ["zones","stacks","map"]){
  const options={pollutionStyle,labels:true,ambientEffects:true,lodAggregate:"sum",organicEdges:true};
  const a=s.compileScene(reference,options), b=legacy.compileScene(reference,options);
  assert.deepEqual(a,b);
  for(const level of [0,1,2,3])assert.deepEqual(f.decorate(l.compile(l.prepare(a),level,options),options),oldEffects.decorate(oldLOD.compile(oldLOD.prepare(b),level,options),options));
 }
});
