import * as PIXI from "pixi.js";
import {BiomeRenderer,defineAssetPack,defineCatalog,inspectAssetFrame,renderFrame,type AssetPack,type Scene} from "biomerenderer";

const mount=document.querySelector<HTMLElement>("#density-map")!;
const button=document.querySelector<HTMLButtonElement>("#density-create")!;
const stop=document.querySelector<HTMLButtonElement>("#density-destroy")!;
const status=document.querySelector<HTMLOutputElement>("#density-status")!;
const legend=document.querySelector<HTMLElement>("#density-legend")!;
const levels=[1,2,4] as const;
let renderer:BiomeRenderer|null=null;
let mounting=false;

// Same footprint and distinctive outline at all three densities; only the internal pattern changes.
function makePack():AssetPack{
 const pages=levels.map(density=>{
  const canvas=document.createElement("canvas");canvas.width=48*density;canvas.height=32*density;
  const c=canvas.getContext("2d")!;c.scale(density,density);
  c.fillStyle="#ff00ff";c.fillRect(4,4,40,24);
  c.fillStyle="#24384b";c.fillRect(5,5,38,22);
  for(let y=5*density;y<27*density;y++)for(let x=5*density;x<43*density;x++){
   const h=((x*73)^(y*97))&7;
   c.fillStyle=["#286a76","#3a8290","#6fa9a9","#d9dfbd"][h%4]!;
   c.fillRect(x/density,y/density,1/density,1/density);
  }
  return {src:canvas.toDataURL("image/png"),width:canvas.width,height:canvas.height};
 });
 const frames:Record<string,{page:number;x:number;y:number;width:number;height:number;anchor:{x:number;y:number};density:1|2|4}>={};
 levels.forEach((density,page)=>{
  const f={page,x:0,y:0,width:48*density,height:32*density,anchor:{x:24*density,y:19*density},density};
  for(const suffix of ["","/1","/2"])frames["symbol/sample-"+density+suffix]=f;
 });
 return defineAssetPack({version:1,pages,frames,families:{layers:{"sample-1":"pfas","sample-2":"pfas","sample-4":"pfas"}}});
}
async function create(){
 if(renderer||mounting)return;
 mounting=true;button.disabled=true;status.textContent="Initializing…";
 try{
  const assetPack=makePack();
  const catalog=defineCatalog({defaultBiome:"sample",biomes:{sample:{label:"Sample",sprite:"sol"}},
    layers:Object.fromEntries(levels.map(d=>["density-"+d,{label:"Density ×"+d,sprite:"sample-"+d,color:"#286a76"}])),objects:{}},assetPack);
  const scene:Scene={width:3,height:1,cells:levels.map((d,x)=>({x,y:0,decoration:"none",layers:{["density-"+d]:12},label:"Density ×"+d}))};
  renderer=await BiomeRenderer.create({container:mount,pixi:PIXI,catalog,assetPack});
  renderer.setScene(scene,{lod:0,labels:false,surfaceTint:"off",ambientEffects:false,grid:false});
  renderer.on("cellClick",c=>{if(c)status.textContent="Selected "+c.label;});
  legend.replaceChildren();
  for(const d of levels){
   const f=inspectAssetFrame("symbol/sample-"+d,assetPack),canvas=await renderFrame("symbol/sample-"+d,{assetPack});
   canvas.style.width=String(f.width/(f.density??1)*2)+"px";canvas.style.height=String(f.height/(f.density??1)*2)+"px";
   canvas.style.imageRendering="pixelated";canvas.setAttribute("aria-hidden","true");
   const item=document.createElement("div");item.append(canvas,document.createTextNode(" ×"+d+" ("+f.width+"×"+f.height+" px)"));legend.append(item);
  }
  stop.disabled=false;status.textContent="Ready · "+renderer.getPerformance().backend+" · 3 equal logical footprints";
 }catch(e){renderer?.destroy();renderer=null;button.disabled=false;status.textContent="Failed: "+String(e);console.error(e);}
 finally{mounting=false;}
}
button.onclick=()=>{void create();};
stop.onclick=()=>{renderer?.destroy();renderer=null;button.disabled=false;stop.disabled=true;legend.replaceChildren();status.textContent="Destroyed";};
