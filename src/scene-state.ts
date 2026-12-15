import type { CellUpdate, Scene, SceneCell } from "./types.js";

const key = (x:number,y:number) => x + "," + y;
const fields = ["biome","decoration","highlight","effect","label"] as const;
function same(a:SceneCell,b:SceneCell) {
  if(fields.some(k=>a[k]!==b[k]))return false;
  const aa=a.layers,bb=b.layers;
  if((aa===undefined)!==(bb===undefined))return false;
  if(aa&&bb&&(Object.keys(aa).length!==Object.keys(bb).length||Object.keys(aa).some(k=>!Object.hasOwn(bb,k)||aa[k]!==bb[k])))return false;
  const ao=a.objects,bo=b.objects;
  if((ao===undefined)!==(bo===undefined))return false;
  return !ao||!bo||(ao.length===bo.length&&ao.every((v,i)=>v===bo[i]));
}

/** Current scene has already passed compiler validation. This function performs no rendering. */
export function applyCellUpdates(scene:Scene,updates:readonly CellUpdate[]):{scene:Scene;changed:boolean}{
  if(!Array.isArray(updates))throw new TypeError("Cell updates must be an array");
  const width=scene.shape?.[0]?.length??scene.width??5,height=scene.shape?.length??scene.height??4;
  const cells=new Map((scene.cells??[]).map(c=>[key(c.x,c.y),c]));
  const seen=new Set<string>();let changed=false;
  for(const u of updates){
    if(!u||typeof u!=="object"||(u.op!=="replace"&&u.op!=="reset"))throw new TypeError("Unknown cell update operation");
    const c=u.op==="replace"?u.cell:u;
    if(!c||typeof c!=="object"||!Number.isSafeInteger(c.x)||!Number.isSafeInteger(c.y)||c.x<0||c.y<0||c.x>=width||c.y>=height|| (scene.shape!==undefined&&scene.shape[c.y]?.[c.x]!=="1"))throw new RangeError("Cell update targets an inactive or out-of-range cell");
    const k=key(c.x,c.y);if(seen.has(k))throw new Error("Duplicate cell update: "+k);seen.add(k);
    if(u.op==="reset"){if(cells.delete(k))changed=true;continue;}
    const next=structuredClone(u.cell);
    // Always compile an unrecognized runtime payload, never skip invalid input as a no-op.
    const allowed=["x","y","biome","layers","objects","decoration","highlight","effect","label"];
    if(Object.keys(next).some(k=>!allowed.includes(k)))throw new TypeError("Unknown cell field");
    if(next.layers!==undefined&&(!next.layers||typeof next.layers!=="object"||Array.isArray(next.layers)||Object.values(next.layers).some(v=>typeof v!=="number"||!Number.isSafeInteger(v)||v<0)))throw new TypeError("Invalid layer values");
    if(next.objects!==undefined&&(!Array.isArray(next.objects)||Array.from(next.objects).some(v=>typeof v!=="string")))throw new TypeError("Invalid objects");
    if(next.label!==undefined&&typeof next.label!=="string")throw new TypeError("Invalid label");
    if(next.highlight!==undefined&&typeof next.highlight!=="boolean")throw new TypeError("Invalid highlight");
    if(next.biome!==undefined&&typeof next.biome!=="string")throw new TypeError("Invalid biome");
    if(next.decoration!==undefined&&!["auto","full","compact","none"].includes(next.decoration))throw new TypeError("Invalid decoration");
    if(next.effect!==undefined&&!["pulse","none"].includes(next.effect))throw new TypeError("Invalid effect");
    const previous=cells.get(k);
    if(previous&&same(previous,next))continue;
    cells.set(k,next);changed=true;
  }
  return changed?{scene:{...scene,cells:[...cells.values()]},changed:true}:{scene,changed:false};
}
