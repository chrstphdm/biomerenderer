const {test}=require("node:test");
const assert=require("node:assert/strict");
const {BiomeRenderer,inspectScene}=require("../dist/index.js");
const {applyCellUpdates}=require("../dist/scene-state.js");
const {createReusePool}=require("../dist/internal/reconcile.js");
const initial={shape:["110","111"],regions:[{x:0,y:0,width:1,height:2,biome:"lac"}],cells:[
  {x:0,y:0,biome:"foret",layers:{pfas:8},objects:["plantes"]},{x:1,y:0,layers:{metaux:2,solvants:3}}
]};
test("batch replaces explicit overrides and reset inherits region",()=>{
 const before=structuredClone(initial),updates=[{op:"reset",x:0,y:0},{op:"replace",cell:{x:1,y:0,layers:{pfas:4}}},{op:"replace",cell:{x:2,y:1,objects:["bacteries"]}}];
 const r=applyCellUpdates(initial,updates);
 const expected={...initial,cells:[{x:1,y:0,layers:{pfas:4}},{x:2,y:1,objects:["bacteries"]}]};
 assert.equal(r.changed,true);assert.deepEqual(r.scene,expected);
 assert.deepEqual(inspectScene(r.scene),inspectScene(expected));
 assert.equal(inspectScene(r.scene).cells.find(c=>c.x===0&&c.y===0).biome,"lac");
 updates[1].cell.layers.pfas=9;assert.deepEqual(r.scene,expected);assert.deepEqual(initial,before);
});
test("no-op batch returns existing scene and ignores layer key ordering",()=>{
 const r=applyCellUpdates(initial,[{op:"replace",cell:{x:1,y:0,layers:{solvants:3,metaux:2}}},{op:"reset",x:2,y:1}]);
 assert.equal(r.changed,false);assert.equal(r.scene,initial);
 assert.equal(applyCellUpdates(initial,[]).changed,false);
});
test("invalid batches cannot mutate original scene",()=>{
 const before=structuredClone(initial);
 for(const u of [[{op:"reset",x:2,y:0}],[{op:"reset",x:-1,y:0}],[{op:"reset",x:0,y:0},{op:"replace",cell:{x:0,y:0}}],[{op:"replace",cell:{x:1,y:0,layers:null}}],[{op:"replace",cell:{x:1,y:0,pollutants:{pfas:2}}}],[{op:"unknown"}]]){
  assert.throws(()=>applyCellUpdates(initial,u));assert.deepEqual(initial,before);
 }
});
test("reuse pool respects duplicates and destroys only unclaimed objects once",()=>{
 const d={sprite:"highlight",x:1,y:2,scale:1},other={...d,x:3};let n=0;
 const a={destroy(){n++;}},b={destroy(){n++;}},c={destroy(){n++;}};
 const pool=createReusePool(new Map([[0,a],[1,b],[2,c]]),[d,d,other]);
 const picked=[pool.take(d),pool.take(d)];assert.equal(new Set(picked).size,2);assert.ok(picked.includes(a)&&picked.includes(b));assert.equal(pool.take(d),undefined);
 assert.equal(pool.dispose(),1);assert.equal(pool.dispose(),0);assert.equal(n,1);
});
function mockPixi(){
 const sprites=[];
 const counts={images:0,textureCreated:0,textureDestroyed:0,appDestroyed:0,objectsCreated:0,objectsDestroyed:0,observers:0};
 class Item{
  constructor(texture){this.texture=texture;this.position=this.anchor=this.scale={set(){}};this.alpha=1;counts.objectsCreated++;}
  destroy(){assert.ok(!this.destroyed,"double object destroy");this.destroyed=true;this.parent?.removeChild(this);counts.objectsDestroyed++;}
 }
 class Container extends Item{
  children=[];
  addChild(c){c.parent?.removeChild(c);this.children.push(c);c.parent=this;}
  removeChild(c){this.children=this.children.filter(x=>x!==c);c.parent=null;}
  removeChildren(){for(const c of this.children)c.parent=null;this.children=[];}
  destroy(options){if(options?.children)for(const c of [...this.children])c.destroy(options);super.destroy();}
 }
 class Texture{
  constructor(options={}){this.source=options.source??{};this.frame=options.frame;counts.textureCreated++;}
  static from(){return new Texture();}
  destroy(){assert.ok(!this.destroyed,"double texture destroy");this.destroyed=true;counts.textureDestroyed++;}
 }
 const canvas={style:{},listeners:new Map(),setAttribute(){},addEventListener(n,f){this.listeners.set(n,f);},removeEventListener(n){this.listeners.delete(n);},remove(){this.parent?.remove(this);}};
 class Application{
  async init(){this.canvas=canvas;this.stage=new Container();this.screen={width:800,height:600};this.renderer={name:"mock",resize(){}};}
  render(){}
  destroy(){counts.appDestroyed++;this.stage?.destroy({children:true});}
 }
 class Sprite extends Item{constructor(texture){super(texture);this.anchor={set:(x,y)=>{this.anchorValue=[x,y];}};this.scale={set:s=>{this.scaleValue=s;}};this.position={set:(x,y)=>{this.positionValue=[x,y];}};sprites.push(this);}}
 const pixi={VERSION:"8.23.0",Application,Container,Texture,Sprite,Text:Item,Rectangle:class{constructor(x,y,width,height){Object.assign(this,{x,y,width,height});}}};
 const container={clientWidth:800,clientHeight:600,children:[],appendChild(c){c.parent=this;this.children.push(c);},remove(c){this.children=this.children.filter(x=>x!==c);c.parent=null;}};
 const saved=new Map();
 for(const [k,v] of Object.entries({Image:class{set src(s){counts.images++;if(s==="./density.png"){this.naturalWidth=384;this.naturalHeight=128;}queueMicrotask(()=>this.onload());}},ResizeObserver:class{observe(){counts.observers++;}disconnect(){counts.observers--;}},requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{}})){saved.set(k,Object.getOwnPropertyDescriptor(globalThis,k));Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});}
 return {pixi,container,counts,canvas,sprites,restore(){for(const [k,v] of saved){if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k];}}};
}
test("public renderer patches with actual backend control flow and mocked Pixi/DOM",async()=>{
 const m=mockPixi();
 try{
  const renderer=await BiomeRenderer.create({container:m.container,pixi:m.pixi});
  assert.equal(renderer.getScene(),null);assert.throws(()=>renderer.updateCells([]),/Set a scene/);
  renderer.setScene(initial,{lod:0,culling:false,labels:true});
  renderer.zoomAt(1.25);const camera=renderer.getCamera(),images=m.counts.images;
  const before=renderer.getScene();before.cells[0].layers.pfas=1;assert.equal(renderer.getScene().cells[0].layers.pfas,8);
  const oldStats=renderer.getPerformance();renderer.updateCells([]);assert.deepEqual(renderer.getPerformance(),oldStats);
  assert.throws(()=>renderer.updateCells([{op:"replace",cell:{x:0,y:0,layers:{missing:1}}}]));
  assert.equal(renderer.getScene().cells[0].layers.pfas,8);assert.deepEqual(renderer.getCamera(),camera);
  renderer.updateCells([{op:"replace",cell:{x:0,y:0,biome:"foret",layers:{pfas:4},objects:["plantes"]}}]);
  assert.deepEqual(renderer.getCamera(),camera);assert.equal(renderer.getScene().cells[0].layers.pfas,4);
  const stats=renderer.getPerformance();assert.ok(stats.lastPatch.reused>0);assert.ok(stats.lastPatch.created>0);assert.ok(stats.lastPatch.discarded>0);assert.equal(m.counts.images,images);
  renderer.setLOD(2);renderer.setCulling(true);
  renderer.updateCells([{op:"reset",x:0,y:0}]);
  assert.equal(renderer.getLOD().level,2);assert.equal(renderer.getRenderOptions().lod,2);assert.equal(renderer.getRenderOptions().culling,true);assert.equal(renderer.getPerformance().culling,true);
  assert.equal(inspectScene(renderer.getScene()).cells.find(c=>c.x===0&&c.y===0).biome,"lac");
  renderer.destroy();renderer.destroy();assert.equal(m.container.children.length,0);assert.equal(m.canvas.listeners.size,0);assert.equal(m.counts.observers,0);assert.equal(m.counts.appDestroyed,1);assert.equal(m.counts.textureCreated,m.counts.textureDestroyed);assert.equal(m.counts.objectsCreated,m.counts.objectsDestroyed);assert.throws(()=>renderer.getScene(),/destroyed/);
 }finally{m.restore();}
});
test("host callback failure during scene application fails closed",async()=>{
 const m=mockPixi();
 try{
   const renderer=await BiomeRenderer.create({container:m.container,pixi:m.pixi});
   renderer.setScene(initial,{lod:0});
   renderer.on("cameraChange",()=>{throw Error("host callback failed");});
   assert.throws(()=>renderer.updateCells([{op:"reset",x:0,y:0}]),/host callback failed/);
   assert.throws(()=>renderer.getScene(),/destroyed/);assert.equal(m.container.children.length,0);assert.equal(m.counts.appDestroyed,1);
 }finally{m.restore();}
});

test("live preference change stops and restores effects, preserves camera and detaches listener",async()=>{
 const m=mockPixi();const saved=globalThis.matchMedia;
 const listeners=new Set();let reduce=false,requests=0;
 const media={get matches(){return reduce;},addEventListener(n,f){assert.equal(n,"change");listeners.add(f);},removeEventListener(n,f){listeners.delete(f);}};
 globalThis.matchMedia=()=>media;globalThis.requestAnimationFrame=()=>++requests;
 try{
  const r=await BiomeRenderer.create({container:m.container,pixi:m.pixi});
  r.setScene({width:1,height:1,cells:[{x:0,y:0,effect:"pulse",layers:{pfas:3}}]},{lod:0,animate:true,ambientEffects:true});
  const camera=r.getCamera(),scene=r.getScene(),draws=r.getPerformance().draws,initial=requests;
  assert.equal(listeners.size,1);assert.ok(initial>0);
  reduce=true;for(const f of listeners)f();assert.equal(requests,initial);assert.ok(r.getPerformance().draws<draws);assert.deepEqual(r.getCamera(),camera);assert.deepEqual(r.getScene(),scene);
  reduce=false;for(const f of listeners)f();assert.ok(requests>initial);assert.equal(r.getPerformance().draws,draws);
  r.destroy();assert.equal(listeners.size,0);
 }finally{if(saved===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=saved;m.restore();}
});

test("backend uses physical crop and inverse density scale, including patches",async()=>{
 const m=mockPixi();
 try{
  const outputs=[];
  for(const density of [1,2,4]){
   const x=384-48*density,frame={page:0,x,y:0,width:48*density,height:32*density,anchor:{x:24*density,y:19*density},density};
   const assetPack={version:1,pages:[{src:"./density.png",width:384,height:128}],frames:Object.fromEntries(["symbol/pfas","symbol/pfas/1","symbol/pfas/2"].map(n=>[n,frame]))};
   const renderer=await BiomeRenderer.create({container:m.container,pixi:m.pixi,assetPack});
   try{
    const scene={width:1,height:1,cells:[{x:0,y:0,decoration:"none",layers:{pfas:12}}]};
    renderer.setScene(scene,{lod:0,culling:false,labels:false,surfaceTint:"off",symbolScale:{mode:"value",reference:{pfas:12}}});
    const pick=()=>m.sprites.filter(s=>!s.destroyed&&s.texture?.frame?.x===x&&s.texture.frame.width===48*density&&s.texture.frame.height===32*density);
    const geometry=()=>{const found=pick();assert.equal(found.length,1);const s=found[0],f=s.texture.frame;assert.equal(s.scaleValue*density,renderer.getScene().cells[0].layers.pfas===12?1:.5);return {anchor:s.anchorValue,position:s.positionValue,width:f.width*s.scaleValue,height:f.height*s.scaleValue};};
    const full=geometry();assert.equal(full.width,48);assert.equal(full.height,32);
    renderer.updateCells([{op:"replace",cell:{x:0,y:0,decoration:"none",layers:{pfas:6}}}]);
    const reduced=geometry();assert.equal(reduced.width,24);assert.equal(reduced.height,16);
    outputs.push({full,reduced,camera:renderer.getCamera()});
   }finally{renderer.destroy();}
  }
  assert.deepEqual(outputs[0],outputs[1]);assert.deepEqual(outputs[0],outputs[2]);assert.equal(m.container.children.length,0);
 }finally{m.restore();}
});
test("a restored WebGL context redraws the current static scene once without changing the view",async()=>{
 const m=mockPixi();
 let renders=0;
 m.pixi.Application.prototype.render=()=>{renders++;};
 try{
  const renderer=await BiomeRenderer.create({container:m.container,pixi:m.pixi});
  const restore=m.canvas.listeners.get("webglcontextrestored");
  assert.equal(typeof restore,"function");
  restore();
  assert.equal(renders,0);
  renderer.setScene(initial,{lod:2}).zoomAt(1.25).updateCells([{op:"reset",x:0,y:0}]);
  const camera=renderer.getCamera(),stats=renderer.getPerformance(),before=renders;
  renderer.on("cameraChange",()=>assert.fail("restoring a context is not a camera change"));
  restore();
  assert.equal(renders,before+1);
  assert.deepEqual(renderer.getCamera(),camera);
  assert.deepEqual(renderer.getPerformance(),stats);
  renderer.destroy();
  assert.equal(m.canvas.listeners.size,0);
  restore();
  assert.equal(renders,before+1);
 }finally{m.restore();}
});
