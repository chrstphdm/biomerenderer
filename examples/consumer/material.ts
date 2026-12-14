import * as PIXI from "pixi.js";
import {BiomeRenderer,defineAssetPack,defineCatalog,type AssetFrame,type Scene} from "biomerenderer";
const mount=document.querySelector<HTMLElement>("#material-map")!;
const create=document.querySelector<HTMLButtonElement>("#material-create")!;
const patch=document.querySelector<HTMLButtonElement>("#material-patch")!;
const destroy=document.querySelector<HTMLButtonElement>("#material-destroy")!;
const level=document.querySelector<HTMLSelectElement>("#material-lod")!;
const output=document.querySelector<HTMLOutputElement>("#material-status")!;
let renderer:BiomeRenderer|null=null,clean=false;
const density=2,w=64*density,h=32*density;
function makePack(){
 const canvas=document.createElement("canvas");canvas.width=w*8;canvas.height=h*4;
 const ctx=canvas.getContext("2d")!,frames:Record<string,AssetFrame>={};
 for(let k=0;k<2;k++)for(let mask=0;mask<16;mask++){
  const ox=(mask%8)*w,oy=(k*2+Math.floor(mask/8))*h,im=ctx.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const a=(x+.5-w/2)/(w/2),b=(y+.5-h/2)/(h/2),u=(a+b)/2+.5,v=(b-a)/2+.5;
   if(u<0||u>1||v<0||v>1)continue;
   const body=Math.hypot((u-.5)/.43,(v-.5)/.43)<1;
   const bridge=((mask&1)&&u<.5&&Math.abs(v-.5)<.31)||((mask&2)&&u>.5&&Math.abs(v-.5)<.31)||((mask&4)&&v<.5&&Math.abs(u-.5)<.31)||((mask&8)&&v>.5&&Math.abs(u-.5)<.31);
   if(!body&&!bridge)continue;
   const n=((Math.floor(Math.sin(u*Math.PI)*64)*73)^(Math.floor(Math.sin(v*Math.PI)*64)*97))&31;
   const rgb=k===0?[45+n,94+n,105+n]:[120+n,62+n,36+n];
   im.data.set([...rgb,230],(y*w+x)*4);
  }
  ctx.putImageData(im,ox,oy);frames["material/sample-"+k+"/"+mask]={page:0,x:ox,y:oy,width:w,height:h,anchor:{x:w/2,y:h/2},density};
 }
 return defineAssetPack({version:1,pages:[{src:canvas.toDataURL(),width:canvas.width,height:canvas.height}],frames});
}
const scene:Scene={shape:["1111","1011","1111"],cells:[{x:0,y:0,layers:{a:8}},{x:1,y:0,layers:{a:8}},{x:2,y:0,layers:{a:8,b:5}},{x:2,y:1,layers:{a:8}},{x:3,y:1,layers:{b:8}},{x:0,y:2,layers:{b:8}}]};
function status(){output.textContent=renderer?"Ready · LOD "+renderer.getLOD()?.level+" · middle cell "+(clean?"clean":"occupied"):"Destroyed";}
create.onclick=async()=>{
 if(renderer)return;create.disabled=true;
 try{
  const assetPack=makePack(),catalog=defineCatalog({defaultBiome:"sample",biomes:{sample:{label:"Sample",sprite:"sol"}},layers:{a:{label:"Material A",sprite:"pfas",color:"#286a76",material:"sample-0"},b:{label:"Material B",sprite:"metaux",color:"#a85130",material:"sample-1"}},objects:{}},assetPack);
  renderer=await BiomeRenderer.create({container:mount,pixi:PIXI,catalog,assetPack});
  clean=false;level.value="0";
  renderer.setScene(scene,{lod:0,layerStyle:"map",surfaceTint:"material",tintOpacity:1,grid:false});
  patch.disabled=destroy.disabled=level.disabled=false;status();
 }catch(e){renderer?.destroy();renderer=null;create.disabled=false;output.textContent=String(e);console.error(e);}
};
patch.onclick=()=>{if(!renderer)return;clean=!clean;renderer.updateCells([{op:"replace",cell:{x:1,y:0,layers:clean?{}:{a:8}}}]);status();};
level.onchange=()=>{renderer?.setLOD(Number(level.value) as 0|1|2|3);status();};
destroy.onclick=()=>{renderer?.destroy();renderer=null;create.disabled=false;patch.disabled=destroy.disabled=level.disabled=true;status();};
