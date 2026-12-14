const { test }=require("node:test");
const assert=require("node:assert/strict");
const { defineAssetPack,defineCatalog,inspectScene,inspectAssetFrame,builtInCatalog }=require("../dist/index.js");
const {createAssets}=require("../dist/assets.js");
const createScene=require("../dist/internal/scene.js");
const createLOD=require("../dist/internal/lod.js");
const createEffects=require("../dist/internal/effects.js");
const createSpatial=require("../dist/internal/spatial.js");
const createBackend=require("../dist/internal/renderer.js");
const oldAtlas=require("../prototype/atlas.js");
const make=()=>({
 version:1,pages:[{src:"./assets/kitchen.png",width:64,height:32}],
 families:{biomes:{counter:"sol",table:"sol"},layers:{"sauce-art":"solvants"},objects:{"carrot-art":"plantes"}},
 frames:{"symbol/sauce-art":{page:0,x:32,y:0,width:32,height:32,anchor:{x:16,y:24}},"agent/carrot-art":{page:0,x:0,y:0,width:32,height:32,anchor:{x:16,y:24}}}
});
const makeCatalog=()=>({defaultBiome:"counter",biomes:{counter:{label:"Counter",sprite:"counter"},table:{label:"Table",sprite:"table"}},layers:{sauce:{label:"Sauce",sprite:"sauce-art",color:"#b83224"}},objects:{ingredient:{label:"Ingredient",sprite:"carrot-art"}}});
test("reference resolver preserves every atlas rectangle and anchor",()=>{
 const a=createAssets(defineAssetPack());
 for(const [name,[page,x,y,width,height]] of Object.entries(oldAtlas.frames))assert.deepEqual(a.resolve(name),{page,x,y,width,height,anchor:{x:oldAtlas.anchor[0],y:oldAtlas.anchor[1]},source:"reference"});
});
test("external frames, explicit reference fallbacks and immutable snapshots",()=>{
 const raw=make(),pack=defineAssetPack(raw),a=createAssets(pack);
 raw.frames["symbol/sauce-art"].anchor.x=0;raw.pages[0].src="changed.png";
 const f=inspectAssetFrame("symbol/sauce-art",pack);assert.deepEqual(f,{page:oldAtlas.pages.length,x:32,y:0,width:32,height:32,anchor:{x:16,y:24},source:"external"});
 assert.deepEqual(a.resolve("symbol/sauce-art/1"),a.resolve("symbol/solvants/1"));
 assert.deepEqual(a.resolve("ground/counter/0/0/0"),a.resolve("ground/sol/0/0/0"));
 assert.equal(a.has("transition/counter/table/0/0"),false);
 assert.equal(a.pages.at(-1).src,"./assets/kitchen.png");
 assert.throws(()=>inspectAssetFrame("agent/carrot-art"));assert.ok(Object.isFrozen(pack.frames["agent/carrot-art"].anchor));
});
test("new family scene compiles all styles and LODs with resolvable frames, no data change",()=>{
 const pack=defineAssetPack(make()),assets=createAssets(pack),cat=defineCatalog(makeCatalog(),pack),s=createScene(cat,assets),f=createEffects(cat,assets),l=createLOD(s,f);
 const scene={width:3,height:2,regions:[{x:1,y:0,width:2,height:2,biome:"table"}],cells:[{x:0,y:0,pollutants:{sauce:7},agents:["ingredient"]}]};
 const before=structuredClone(scene);
 for(const pollutionStyle of ["zones","stacks","map"]){const options={pollutionStyle,labels:true};const plan=l.prepare(s.compileScene(scene,options));for(let level=0;level<4;level++){const p=l.compile(plan,level,options);for(const d of p.draws)if(d.sprite)assert.ok(assets.resolve(d.sprite));}assert.equal(plan.hits[0].pollutants.sauce,7);}
 assert.deepEqual(scene,before);
 const result=inspectScene({width:1,height:1,cells:[{x:0,y:0,layers:{sauce:7},objects:["ingredient"]}]},{},cat,pack);
 assert.equal(result.cells[0].biome,"counter");assert.equal(result.cells[0].layers.sauce,7);assert.throws(()=>defineCatalog(makeCatalog()));
});
test("new frame anchor drives spatial bounds and visibility",()=>{
 const a=createAssets(defineAssetPack(make())),spatial=createSpatial(a);
 const d={sprite:"agent/carrot-art",x:100,y:100,scale:2};
 assert.deepEqual(spatial.bounds(d),[68,52,132,116]);
 const plan={draws:[d]},camera={width:20,height:20,toWorld:(x,y)=>({x:x+115,y:y+100}),toScreen:(x,y)=>({x:x-115,y:y-100})};
 assert.deepEqual(spatial.query(plan,camera),[0]);
});
test("explicit custom border between two new families sharing a base",()=>{
 const raw=make();raw.frames["transition/counter/table/0/0"]={page:0,x:0,y:0,width:32,height:32,anchor:{x:16,y:24}};
 const a=createAssets(defineAssetPack(raw));assert.equal(a.resolve("transition/counter/table/0/0").source,"external");assert.equal(a.has("transition/counter/table/1/0"),false);
});
test("invalid manifests and unresolved resources fail before GPU initialization",()=>{
 const invalid=[p=>p.version=2,p=>p.pages[0].src="javascript:alert(1)",p=>p.pages[0].src="//example.com/x.png",p=>p.frames["agent/carrot-art"].width=99,p=>p.frames["agent/carrot-art"].anchor.y=40,p=>p.frames["agent/carrot-art"].page=1,p=>p.families.biomes.counter="unknown",p=>p.families.biomes.sol="prairie",p=>p.frames["unknown/frame"]=p.frames["agent/carrot-art"]];
 for(const edit of invalid){const p=make();edit(p);assert.throws(()=>defineAssetPack(p));}
});
test("image dimensions failure destroys already allocated textures (mock backend)",async()=>{
 const saved={Image:globalThis.Image,cancelAnimationFrame:globalThis.cancelAnimationFrame};
 let created=0,destroyed=0,appDestroyed=0;
 globalThis.cancelAnimationFrame=()=>{};
 globalThis.Image=class {set src(value){this.naturalWidth=1;this.naturalHeight=1;queueMicrotask(()=>this.onload());}};
 const pixi={Application:class {async init(){this.canvas={remove(){}};}destroy(){appDestroyed++;}},Texture:{from(){created++;return {source:{},destroy(){destroyed++;}};}}};
 try{
  const a=createAssets(defineAssetPack(make())),s=createScene(builtInCatalog,a),f=createEffects(builtInCatalog,a),l=createLOD(s,f);
  const Backend=createBackend(s,l,f,a);
  await assert.rejects(Backend.create({container:{clientWidth:100,clientHeight:100},PIXI:pixi}),/dimensions do not match/);
  assert.equal(created,oldAtlas.pages.length);assert.equal(destroyed,created);assert.equal(appDestroyed,1);
 }finally{if(saved.Image===undefined)delete globalThis.Image;else globalThis.Image=saved.Image;if(saved.cancelAnimationFrame===undefined)delete globalThis.cancelAnimationFrame;else globalThis.cancelAnimationFrame=saved.cancelAnimationFrame;}
});
