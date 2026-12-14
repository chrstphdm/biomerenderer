/* V6.3 lab. Measures CPU stages, never GPU completion or browser FPS. */
"use strict";
const assert=require("node:assert/strict");
const os=require("node:os");
const {performance}=require("node:perf_hooks");
const {execFileSync}=require("node:child_process");
const {writeFileSync}=require("node:fs");
const {builtInCatalog,defineAssetPack,API_VERSION}=require("../dist/index.js");
const {createAssets}=require("../dist/assets.js");
const {applyCellUpdates}=require("../dist/scene-state.js");
const createScene=require("../dist/internal/scene.js");
const createLOD=require("../dist/internal/lod.js");
const createEffects=require("../dist/internal/effects.js");
const createSpatial=require("../dist/internal/spatial.js");
const {createReusePool}=require("../dist/internal/reconcile.js");
const {Camera}=require("../dist/internal/camera.js");
const args=process.argv.slice(2);
const smoke=args.includes("--smoke");
const output=args.find(a=>a.startsWith("--json="))?.slice(7);
if(args.some(a=>a!=="--smoke"&&!a.startsWith("--json=")))throw Error("Usage: node benchmarks/cpu.cjs [--smoke] [--json=path]");
const sizes=smoke?[16,48]:[16,48,96,160,200];
const samples=smoke?3:7, warmups=2;
const asset=createAssets(defineAssetPack()),sceneEngine=createScene(builtInCatalog,asset),effects=createEffects(builtInCatalog,asset),lod=createLOD(sceneEngine,effects);
const key=(x,y)=>x+","+y;
function random(seed){let state=seed>>>0;return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};}
function fixture(n,density){
  const rand=random(7301+n),cells=[];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    if(rand()>=density)continue;
    const layers={};
    for(const category of ["pfas","metaux","solvants"])if(rand()<.55)layers[category]=1+Math.floor(rand()*100);
    if(!Object.keys(layers).length)layers.pfas=1;
    cells.push({x,y,layers,objects:rand()<.25?["plantes"]:[]});
  }
  return {width:n,height:n,seed:42,regions:[{x:Math.floor(n/2),y:0,width:n-Math.floor(n/2),height:n,biome:"lac"}],cells};
}
function legacy(s){return {...s,cells:s.cells.map(({layers,objects,...rest})=>({...rest,pollutants:layers??{},agents:objects??[]}))};}
function stats(xs){
  const a=[...xs].sort((a,b)=>a-b);
  const at=q=>a[Math.ceil(q*a.length)-1];
  return {medianMs:+at(.5).toFixed(3),p95Ms:+at(.95).toFixed(3),minMs:+a[0].toFixed(3),maxMs:+a.at(-1).toFixed(3)};
}
function timer(fn){const start=performance.now(),value=fn();return {value,ms:performance.now()-start};}
function cameraFor(plan,scale){
  const c=new Camera();c.resize(1280,720);c.setWorld(plan.width,plan.height);
  c.set({scale,x:0,y:0});c.centerOn(plan.width/2,plan.height/2);return c;
}
function selected(plan,camera,spatial){
  const indices=spatial.query(plan,camera);
  const visible=lod.visibleLabels({draws:indices.map(i=>plan.draws[i])},camera);
  return indices.filter(i=>!plan.draws[i].screenSize||visible.has(plan.draws[i]));
}
function brute(plan,c,spatial){
  const a=c.toWorld(0,0),b=c.toWorld(c.width,c.height);
  return plan.draws.flatMap((d,i)=>{
    if(d.screenSize){const p=c.toScreen(d.x,d.y),w=d.text.length*d.screenSize*.8+8;return p.x+w/2>=0&&p.x-w/2<=c.width&&p.y+6>=0&&p.y-d.screenSize-6<=c.height?[i]:[];}
    const r=spatial.bounds(d);
    return r[0]<=b.x&&r[2]>=a.x&&r[1]<=b.y&&r[3]>=a.y?[i]:[];
  });
}
function measure(n,density,level){
  const source=fixture(n,density),snapshot=JSON.stringify(source),options={pollutionStyle:"zones",labels:true,ambientEffects:true,lodAggregate:"sum",organicEdges:true};
  const cell=source.cells.find(c=>c.x===Math.floor(n/2)&&c.y===Math.floor(n/2))??{x:Math.floor(n/2),y:Math.floor(n/2),layers:{}};
  const patch=[{op:"replace",cell:{...cell,layers:{...cell.layers,pfas:(cell.layers.pfas??0)+1}}}];
  const timings={};let counts;
  for(let run=0;run<warmups+samples;run++){
    const times={};
    const stage=(name,fn)=>{const t=timer(fn);times[name]=t.ms;return t.value;};
    const original=stage("sceneCompile",()=>sceneEngine.compileScene(legacy(source),options));
    const prepared=stage("lodPrepare",()=>lod.prepare(original));
    const plan=stage("lodCompileAndEffects",()=>effects.decorate(lod.compile(prepared,level,options),options));
    const spatial=createSpatial(asset),camera=cameraFor(plan, [1,.5,.25,.125][level]);
    const cold=stage("spatialCold",()=>spatial.query(plan,camera));
    const warm=stage("spatialWarm",()=>spatial.query(plan,camera));
    const visible=stage("visibleSelection",()=>selected(plan,camera,spatial));
    const next=stage("patchModel",()=>applyCellUpdates(source,patch));
    const patchBase=stage("patchCompile",()=>sceneEngine.compileScene(legacy(next.scene),options));
    const nextPlan=stage("patchLOD",()=>effects.decorate(lod.compile(lod.prepare(patchBase),level,options),options));
    const nextVisible=stage("patchVisibleSelection",()=>selected(nextPlan,camera,spatial));
    let reused=0,discarded=0;
    stage("reconcileCommands",()=>{
      const pool=createReusePool(new Map(visible.map(i=>[i,{destroy(){}}])),plan.draws);
      for(const i of nextVisible)if(pool.take(nextPlan.draws[i]))reused++;
      discarded=pool.dispose();
    });
    // Assertions deliberately outside measured stages; no timing thresholds.
    assert.deepEqual(cold,warm);
    if(run===0)assert.deepEqual(cold,brute(plan,camera,spatial));
    assert.equal(original.hits.length,n*n);
    assert.ok(next.changed);
    assert.equal(patchBase.hitIndex.get(key(cell.x,cell.y)).pollutants.pfas,patch[0].cell.layers.pfas);
    assert.equal(visible.length,reused+discarded);
    assert.ok(reused<=nextVisible.length);
    assert.equal(JSON.stringify(source),snapshot);
    const now={activeCells:original.hits.length,overrides:source.cells.length,draws:plan.draws.length,visible:visible.length,patchDraws:nextPlan.draws.length,patchVisible:nextVisible.length,reused,created:nextVisible.length-reused,discarded};
    if(counts)assert.deepEqual(now,counts);else counts=now;
    if(run>=warmups)for(const [name,ms] of Object.entries(times))(timings[name]??=[]).push(ms);
  }
  return {size:n,density,level,scale:[1,.5,.25,.125][level],counts,timings:Object.fromEntries(Object.entries(timings).map(([k,v])=>[k,stats(v)]))};
}
let sha="unknown";try{sha=execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim();}catch{}
const report={schemaVersion:1,apiVersion:API_VERSION,sha,mode:smoke?"smoke":"full",samples,warmups,viewport:{width:1280,height:720},environment:{node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0]?.model,logicalCpus:os.cpus().length,memoryBytes:os.totalmem()},cases:[]};
for(const n of sizes)for(const density of (smoke?[.2]:[.05,.6]))for(const level of (smoke?[0,3]:[0,1,2,3])){
 const row=measure(n,density,level);report.cases.push(row);
 const t=row.timings,c=row.counts;
 console.log(JSON.stringify({size:n,density,level,cells:c.activeCells,draws:c.draws,visible:c.visible,reused:c.reused,created:c.created,discarded:c.discarded,compileMs:t.sceneCompile.medianMs,lodMs:t.lodCompileAndEffects.medianMs,coldMs:t.spatialCold.medianMs,warmMs:t.spatialWarm.medianMs,patchCompileMs:t.patchCompile.medianMs,reconcileMs:t.reconcileCommands.medianMs}));
}
if(output)writeFileSync(output,JSON.stringify(report,null,2)+"\n");
console.log("CPU benchmark complete: "+report.cases.length+" cases; correctness checks passed. No GPU measurements.");
