/* V6.1.1: same resolved frame and anchor as PixiJS. */
"use strict";
module.exports=function createSpatial(assets){
const cache=new WeakMap(), SIZE=256;
function bounds(d){if(d.sprite){const f=assets.resolve(d.sprite),s=d.scale/(f.density??1);return [d.x-f.anchor.x*s,d.y-f.anchor.y*s,d.x+(f.width-f.anchor.x)*s,d.y+(f.height-f.anchor.y)*s];}const w=d.text.length*d.size*.8+8;return [d.x-w/2,d.y-d.size-6,d.x+w/2,d.y+6];}
function build(plan){if(cache.has(plan))return cache.get(plan);const bins=new Map(),fixed=[],boxes=[];plan.draws.forEach((d,i)=>{const b=bounds(d);boxes.push(b);if(d.screenSize){fixed.push(i);return;}for(let y=Math.floor(b[1]/SIZE);y<=Math.floor(b[3]/SIZE);y++)for(let x=Math.floor(b[0]/SIZE);x<=Math.floor(b[2]/SIZE);x++){const k=x+','+y;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(i);}});const result={bins,fixed,boxes};cache.set(plan,result);return result;}
function query(plan,camera,enabled=true){if(!enabled)return plan.draws.map((_,i)=>i);const {bins,fixed,boxes}=build(plan),a=camera.toWorld(0,0),b=camera.toWorld(camera.width,camera.height),set=new Set();for(let y=Math.floor(a.y/SIZE);y<=Math.floor(b.y/SIZE);y++)for(let x=Math.floor(a.x/SIZE);x<=Math.floor(b.x/SIZE);x++)for(const i of bins.get(x+','+y)??[])set.add(i);const out=[...set].filter(i=>{const r=boxes[i];return r[0]<=b.x&&r[2]>=a.x&&r[1]<=b.y&&r[3]>=a.y;});for(const i of fixed){const d=plan.draws[i],p=camera.toScreen(d.x,d.y),w=d.text.length*d.screenSize*.8+8;if(p.x+w/2>=0&&p.x-w/2<=camera.width&&p.y+6>=0&&p.y-d.screenSize-6<=camera.height)out.push(i);}return out.sort((a,b)=>a-b);}
return {build,query,bounds};
};
