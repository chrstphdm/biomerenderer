/* V6.1: LOD uses the same catalogue as the scene compiler. */
"use strict";
module.exports = function createLOD(S,F) {
const sizes=[1,2,4,8], thresholds=[40,20,10];
function validate(options={}){F.validate(options);const mode=options.lod??'auto',aggregate=options.lodAggregate??'presence';if(mode!=='auto'&&mode!==false&&![0,1,2,3].includes(mode))throw new Error('lod : auto, false ou entier 0–3');if(!['presence','sum'].includes(aggregate))throw new Error('lodAggregate : presence ou sum');return {mode,aggregate};}
function levelFor(scale,previous,mode='auto'){if(mode===false)return 0;if(mode!=='auto')return mode;const pixels=64*scale;let n=previous??thresholds.filter(t=>pixels<t).length;while(n<3&&pixels<thresholds[n]*.85)n++;while(n>0&&pixels>thresholds[n-1]*1.15)n--;return n;}
const nearest=(cells)=>{const x=cells.reduce((a,c)=>a+c.x,0)/cells.length,y=cells.reduce((a,c)=>a+c.y,0)/cells.length;return cells.reduce((best,c)=>((c.x-x)**2+(c.y-y)**2)<((best.x-x)**2+(best.y-y)**2)?c:best,cells[0]);};
function compile(base,level,options={}){
 const {aggregate}=validate(options);if(!sizes[level])throw new Error('LOD invalide');if(level===0)return {...base,lod:0,blockSize:1,groups:[],groupByCell:new Map(),aggregate};
 const size=sizes[level], groups=new Map(),groupByCell=new Map();
 for(const c of base.hits){const x=Math.floor(c.x/size)*size,y=Math.floor(c.y/size)*size,k=`${x},${y}`;if(!groups.has(k))groups.set(k,{x,y,size,members:[]});groups.get(k).members.push(c);}
 const ground=[],compactDecals=[],tints=[],objects=[],labels=[],effects=[];let order=0;

 // Keep exact tile footprint and transitions at all scales. Remove per-cell grid and decorations.
 for(const d of base.draws){if(d.sprite?.startsWith('ground/')){const name=d.sprite.replace(/\/1$/,'/0');ground.push({...d,sprite:name});}else if(d.sprite?.startsWith('transition/'))ground.push(d);else if(d.sprite?.startsWith('tint/'))tints.push(d);else if(d.sprite==='highlight'||d.sprite==='pulse')effects.push(d);}
 function obj(c,draws,offsetY=0){objects.push({depth:c.cy+offsetY,x:c.cx,order:order++,draws});}
 function sprite(name,c,dx=0,dy=0,scale=1){return {sprite:name,x:c.cx+dx,y:c.cy+dy,scale};}
 const output=[],visible=S.displayCategories(options),markerBins=new Map();
 function markerBox(c,dx,dy,scale){return {x:c.cx+dx-24*scale,y:c.cy+dy-19*scale,w:48*scale,h:30*scale};}
 function markerKeys(b){const ks=[];for(let y=Math.floor(b.y/128);y<=Math.floor((b.y+b.h)/128);y++)for(let x=Math.floor(b.x/128);x<=Math.floor((b.x+b.w)/128);x++)ks.push(`${x},${y}`);return ks;}
 function reserveMarker(c,dx,dy,scale){const b=markerBox(c,dx,dy,scale),ks=markerKeys(b);if(ks.some(k=>(markerBins.get(k)??[]).some(a=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y)))return false;for(const k of ks){if(!markerBins.has(k))markerBins.set(k,[]);markerBins.get(k).push(b);}return true;}if(base.pollutionStyle!=='stacks'||options.surfaceTint==='material')for(const d of S.zones(base.hits,base.hitIndex,level,options))tints.push(d);
 for(const g of groups.values()){
   const terrain={};for(const c of g.members)(terrain[c.biome]??=[]).push(c);
   // One representative decor per present terrain per group, on an actual member cell.
   for(const [biome,members] of Object.entries(terrain)){
     const candidates=members.filter(c=>{const d=base.drawsByCell?.get(`${c.x},${c.y}`);return d;});
     // Use actual decoration commands from the original plan; honor explicit none.
     if(candidates.length){
       // A few spatially distributed silhouettes form a grove instead of isolated tiny details.
       const selected=[nearest(candidates)], limit=Math.min(level,candidates.length,Math.max(1,Math.ceil(members.length/(size*size/level))));
       while(selected.length<limit){const distance=c=>Math.min(...selected.map(p=>(p.x-c.x)**2+(p.y-c.y)**2));const next=candidates.filter(c=>!selected.includes(c)).reduce((best,c)=>!best||distance(c)>distance(best)?c:best,null);selected.push(next);}
       for(const c of selected){const d=base.drawsByCell.get(`${c.x},${c.y}`);
         // Compact terrain decals keep their tile footprint and remain below all layer draws.
         if(d.sprite.endsWith('/1')&&(d.compactDecal===true||options.surfaceTint==='material'))compactDecals.push(d);
         else {const scale=Math.min(1+level*.45,Math.max(1,(c.cy-8)/48));obj(c,[{...d,scale}]);}
       }
     }
   }
   const categories={};const agentCounts={};const occupied=[];
   for(const c of g.members){let present=false;for(const [t,n] of Object.entries(c.pollutants)){if(n<=0)continue;present=true;const item=categories[t]??(categories[t]={cells:0,...(aggregate==='sum'?{total:'0'}:{})});item.cells++;if(aggregate==='sum')item.total=(BigInt(item.total)+BigInt(n)).toString();}for(const t of c.agents)agentCounts[t]=(agentCounts[t]??0)+1;if(present)occupied.push(c);}
   const summary={x:g.x,y:g.y,size,activeCells:g.members.length,biomes:Object.fromEntries(Object.entries(terrain).map(([k,v])=>[k,v.length])),categories,agentCounts,aggregation:aggregate};
   output.push(summary);for(const c of g.members)groupByCell.set(`${c.x},${c.y}`,summary);
   const keys=Object.keys(S.catalog.pollutants).filter(t=>categories[t]&&visible.has(t));
   if(keys.length&&base.pollutionStyle!=='map'){const c=nearest(occupied),scale=Math.min(2.5,1+level*.5,Math.max(1,(c.cy-8)/48)),slots={1:[[0,0]],2:[[-12,0],[12,0]],3:[[0,-9],[-14,4],[14,4]],4:[[-14,-7],[14,-7],[-14,7],[14,7]],5:[[0,-12],[-17,-3],[17,-3],[-9,9],[9,9]]}[keys.length];
     keys.forEach((t,i)=>{if(base.pollutionStyle==='zones'){const candidates=g.members.filter(c=>c.pollutants[t]>0),center=nearest(candidates),symbolScale=1+level*.65;const dx=level<2&&keys.length>1?slots[i][0]*.5:0,dy=level<2&&keys.length>1?slots[i][1]*.5:0;const anchor=level<2?center:[...candidates].sort((a,b)=>(a.x-center.x)**2+(a.y-center.y)**2-((b.x-center.x)**2+(b.y-center.y)**2)||a.y-b.y||a.x-b.x).find(c=>reserveMarker(c,dx,dy,symbolScale));if(!anchor)return;obj(anchor,[{...sprite(S.symbolName(t,anchor.x,anchor.y,base.seed),anchor,dx,dy,symbolScale),category:t,groupX:g.x,groupY:g.y}],dy);if(options.labels===true){const item=categories[t];labels.push({text:aggregate==='sum'?item.total:`${item.cells}c`,x:anchor.cx+dx,y:anchor.cy+dy-13*symbolScale,size:11,screenSize:11,outline:true,priority:item.cells,groupX:g.x,groupY:g.y});}return;}const [sx,sy]=slots[i],dx=sx*scale,dy=sy*scale,item=categories[t];const levels=aggregate==='sum'?Number(BigInt(item.total)>4n?4n:BigInt(item.total)):1;const w=keys.length>3?6:9;
       const draws=[];if(options.shadows!==false)draws.push(sprite('stack/shadow',c,dx+2,dy+2,scale*w/10));draws.push({...sprite(S.stackName(t,'volume',levels,w),c,dx,dy,scale),category:t,groupX:g.x,groupY:g.y});obj(c,draws,dy);
       if(options.labels===true){const val=aggregate==='sum'?item.total:`${item.cells}c`;labels.push({text:val,x:c.cx+dx,y:c.cy+dy-levels*8*scale-5,size:11,screenSize:11,outline:true,priority:item.cells,groupX:g.x,groupY:g.y});}
     });
   }
   for(const t of Object.keys(S.catalog.agents).filter(t=>agentCounts[t]&&base.pollutionStyle!=='map')){const c=nearest(g.members.filter(c=>c.agents.includes(t)));obj(c,[sprite(S.objectName(t),c,0,9,Math.min(1.65,1+level*.2))],9);}
 }
 objects.sort((a,b)=>a.depth-b.depth||a.x-b.x||a.order-b.order);
 return {...base,lod:level,blockSize:size,aggregate,groups:output,groupByCell,draws:ground.concat(compactDecals,tints,effects,objects.flatMap(o=>o.draws),labels)};
}
// Same deterministic screen-space label policy for both backends. Details remain in hit payload.
function visibleLabels(plan,camera){const result=new Set(),bins=new Map(),cell=32;
 const list=plan.draws.filter(d=>d.screenSize).sort((a,b)=>(b.priority??0)-(a.priority??0)||a.y-b.y||a.x-b.x);
 for(const d of list){const p=camera.toScreen(d.x,d.y),w=d.text.length*d.screenSize*.72+6,h=d.screenSize+5,box={x:p.x-w/2,y:p.y-h,w,h};if(box.x+box.w<0||box.x>camera.width||box.y+box.h<0||box.y>camera.height)continue;
 const keys=[];for(let y=Math.floor(box.y/cell);y<=Math.floor((box.y+box.h)/cell);y++)for(let x=Math.floor(box.x/cell);x<=Math.floor((box.x+box.w)/cell);x++)keys.push(`${x},${y}`);
 if(keys.some(k=>(bins.get(k)??[]).some(b=>box.x<b.x+b.w&&box.x+box.w>b.x&&box.y<b.y+b.h&&box.y+box.h>b.y)))continue;
 result.add(d);for(const k of keys){if(!bins.has(k))bins.set(k,[]);bins.get(k).push(box);}
 }return result;
}
function prepare(base){const map=new Map(),positions=new Map(base.hits.map(h=>[`${h.cx},${h.cy}`,`${h.x},${h.y}`]));for(const d of base.draws){if(!d.sprite?.startsWith('decor/'))continue;const c=d.cellX!==undefined?`${d.cellX},${d.cellY}`:null;if(c!==null)map.set(c,d);else {const k=positions.get(`${d.x},${d.y}`);if(k!==undefined)map.set(k,d);}}return {...base,drawsByCell:map};}
function init(owner,base,options){const cfg=validate(options);owner.lodOptions={...options};owner.lodMode=cfg.mode;owner.basePlan=prepare(base);owner.lodCache=new Map();owner.lodLevel=undefined;}
function refresh(owner){const level=levelFor(owner.camera.scale,owner.lodLevel??owner.patchLevel,owner.lodMode);if(owner.lodLevel===level)return false;if(!owner.lodCache.has(level))owner.lodCache.set(level,compile(owner.basePlan,level,owner.lodOptions));const plan=owner.lodCache.get(level);const reuse=owner.reusePlan===true;owner.reusePlan=false;owner.patchLevel=undefined;owner.applyPlan(F.decorate(plan,owner.lodOptions),owner.lodLevel!==undefined&&!reuse,reuse);owner.lodLevel=level;owner.emit('lodChange',owner.getLOD());return true;}
function hit(plan,h){if(!h)return null;const result={x:h.x,y:h.y,biome:h.biome,pollutants:{...h.pollutants},agents:[...h.agents],label:h.label};const group=plan.groupByCell?.get(`${h.x},${h.y}`);if(group)result.group=JSON.parse(JSON.stringify(group));return result;}
const methods={getLOD(){return this.plan?{level:this.plan.lod??0,blockSize:this.plan.blockSize??1,groups:this.plan.groups?.length??0,draws:this.plan.draws.length,aggregation:this.plan.aggregate??'presence'}:null;},setLOD(mode){validate({lod:mode});this.lodMode=mode;this.cameraUpdated();return this;}};
return {validate,levelFor,compile,prepare,init,refresh,hit,visibleLabels,methods};
};
