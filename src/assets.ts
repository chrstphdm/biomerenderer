import type { AssetFrame, AssetPack } from "./types.js";
declare function require(path:string):unknown;
type Atlas={anchor:readonly [number,number];pages:readonly string[];frames:Readonly<Record<string,readonly [number,number,number,number,number]>>};
const atlas=require("./internal/atlas.js") as Atlas;
const refs={biomes:["prairie","champ","foret","mer","lac","sol"],layers:["microplastiques","hydrocarbures","metaux","solvants","pfas"],objects:["bacteries","champignons","plantes"]} as const;
type Kind=keyof typeof refs;
type FamilyMaps=Record<Kind,Readonly<Record<string,string>>>;
const kinds:readonly Kind[]=["biomes","layers","objects"];
const own=(o:object,k:string)=>Object.hasOwn(o,k);
function plain(v:unknown,name:string):asserts v is Record<string,unknown>{
  if(v===null||typeof v!=="object"||Array.isArray(v)||![Object.prototype,null].includes(Object.getPrototypeOf(v)))throw new TypeError(name+" must be a plain object");
}
function integer(n:unknown,min:number,max:number,name:string):asserts n is number{
  if(typeof n!=="number"||!Number.isSafeInteger(n)||n<min||n>max)throw new RangeError("Invalid "+name);
}
function source(v:unknown):v is string{
  if(typeof v!=="string"||!v||/[\u0000-\u0020\u007f\\]/.test(v))return false;
  if(/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(v))return true;
  if(/^https?:\/\//i.test(v)){try{const u=new URL(v);return !!u.hostname&&!u.username&&!u.password;}catch{return false;}}
  return !v.startsWith("//")&&!/^[^/]*:/.test(v);
}
function fallback(name:string,maps:FamilyMaps){
  const p=name.split("/");
  function remap(i:number,k:Kind){const key=p[i];if(key!==undefined&&own(maps[k],key))p[i]=maps[k][key]!;}
  switch(p[0]){
    case "ground":case "decor":remap(1,"biomes");break;
    case "transition":remap(1,"biomes");remap(2,"biomes");break;
    case "symbol":case "stack":case "effect":remap(1,"layers");break;
    case "agent":remap(1,"objects");break;
  }
  return p.join("/");
}
// Canonical blob-tiles: a diagonal is allowed only with both touching orthogonal edges.
export function validMaterialMask(mask:number):boolean{
  return Number.isInteger(mask)&&mask>=0&&mask<=255&&[[16,5],[32,6],[64,10],[128,9]].every(([corner,edges])=>!(mask&corner!)||(mask&edges!)===edges);
}
export const materialMasks=Object.freeze(Array.from({length:256},(_,i)=>i).filter(validMaterialMask));
function validFrame(name:string,maps:FamilyMaps){
  if(!/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/.test(name))return false;
  const material=/^material\/[a-z][a-z0-9_-]{0,63}\/(0|[1-9][0-9]{0,2})$/.exec(name);
  if(material)return validMaterialMask(Number(material[1]));
  if(/^material-side\/[a-z][a-z0-9_-]{0,63}\/[xy]$/.test(name))return true;
  const target=fallback(name,maps);
  if(own(atlas.frames,target))return true;
  const p=name.split("/"),b=target.split("/");
  return p.length===5&&p[0]==="transition"&&p[1]!==p[2]&&b[1]===b[2]&&
    (refs.biomes as readonly string[]).includes(b[1]!)&&/^[0-3]$/.test(p[3]!)&&/^[0-2]$/.test(p[4]!);
}
/** Validate/copy manifest only, without network or DOM. */
export function defineAssetPack(input:AssetPack={version:1}):AssetPack{
  plain(input,"assetPack");if(input.version!==1)throw new TypeError("Unsupported asset pack version");
  const rawPages=input.pages??[];
  if(!Array.isArray(rawPages)||rawPages.length>16)throw new RangeError("At most 16 asset pages");
  const pages=Array.from(rawPages,(p,i)=>{
    plain(p,"page "+i);if(!source(p.src))throw new TypeError("Invalid image source for page "+i);
    integer(p.width,1,4096,"page width");integer(p.height,1,4096,"page height");
    return Object.freeze({src:p.src,width:p.width,height:p.height});
  });
  const fm=input.families??{};plain(fm,"families");const maps={} as FamilyMaps;
  for(const kind of kinds){
    const map=fm[kind]??{};plain(map,kind);const pairs=Object.entries(map);
    if(pairs.length>64)throw new RangeError("Too many "+kind+" families");
    const allowed:readonly string[]=refs[kind];
    maps[kind]=Object.freeze(Object.fromEntries(pairs.map(([key,value])=>{
      if(!/^[a-z][a-z0-9_-]{0,63}$/.test(key)||own(Object.prototype,key)||allowed.includes(key)||typeof value!=="string"||!allowed.includes(value))throw new TypeError("Invalid reference fallback: "+key);
      return [key,value];
    })));
  }
  const raw=input.frames??{};plain(raw,"frames");
  const entries=Object.entries(raw);if(entries.length>20000)throw new RangeError("Too many asset frames");
  const frames=Object.fromEntries(entries.map(([name,v])=>{
    if(!validFrame(name,maps))throw new TypeError("Unknown frame slot: "+name);
    plain(v,name);integer(v.page,0,pages.length-1,"frame page");const p=pages[v.page]!;
    integer(v.x,0,p.width-1,"frame x");integer(v.y,0,p.height-1,"frame y");
    integer(v.width,1,p.width-v.x,"frame width");integer(v.height,1,p.height-v.y,"frame height");
    plain(v.anchor,"anchor");integer(v.anchor.x,0,v.width,"anchor x");integer(v.anchor.y,0,v.height,"anchor y");
    const density=v.density===undefined?1:v.density;
    if(density!==1&&density!==2&&density!==4)throw new RangeError("Invalid frame density: "+name);
    if([v.width,v.height,v.anchor.x,v.anchor.y].some(n=>n%density!==0))throw new RangeError("Frame geometry must be divisible by density: "+name);
    if(name.startsWith("material/")&&(v.width!==64*density||v.height!==32*density||v.anchor.x!==32*density||v.anchor.y!==16*density))throw new RangeError("Invalid material geometry: "+name);
    if(name.startsWith("material-side/")&&(v.width!==64*density||v.height!==47*density||v.anchor.x!==32*density||v.anchor.y!==16*density))throw new RangeError("Invalid material side geometry: "+name);
    return [name,Object.freeze({page:v.page,x:v.x,y:v.y,width:v.width,height:v.height,anchor:Object.freeze({x:v.anchor.x,y:v.anchor.y}),...(v.density===undefined?{}:{density})})];
  }));
  return Object.freeze({version:1,pages:Object.freeze(pages),frames:Object.freeze(frames),families:Object.freeze(maps)}) as AssetPack;
}
export interface ResolvedFrame extends AssetFrame{readonly source:"reference"|"external"}
type RuntimePage={src:string;width?:number;height?:number};
/** A single page index space shared by rendering and spatial bounds. */
export function createAssets(pack:AssetPack){
  const maps=pack.families as FamilyMaps;
  const pages:RuntimePage[]=[...atlas.pages.map(src=>({src})),...(pack.pages??[])];
  const frames=pack.frames??{};
  function fallbackName(name:string){return fallback(name,maps);}
  function hasFamily(kind:Kind,key:unknown){return typeof key==="string"&&((refs[kind] as readonly string[]).includes(key)||own(maps[kind],key));}
  function resolve(name:string):ResolvedFrame{
    const base=fallbackName(name),external=own(frames,name)?frames[name]:own(frames,base)?frames[base]:undefined;
    if(external)return {...external,page:atlas.pages.length+external.page,source:"external"};
    const f=own(atlas.frames,base)?atlas.frames[base]:undefined;
    if(!f)throw new Error("Missing asset frame: "+name);
    return {page:f[0],x:f[1],y:f[2],width:f[3],height:f[4],anchor:{x:atlas.anchor[0],y:atlas.anchor[1]},source:"reference"};
  }
  function has(name:string){const base=fallbackName(name);return own(frames,name)||own(frames,base)||own(atlas.frames,base);}
  return {pages,resolve,has,hasFamily,fallbackName};
}
/** Metadata inspection: page indexes refer to the combined atlas. */
export function inspectAssetFrame(name:string,pack:AssetPack={version:1}):ResolvedFrame{
  return createAssets(defineAssetPack(pack)).resolve(name);
}
