import { createAssets, defineAssetPack } from "./assets.js";
import type { AssetPack } from "./types.js";

export interface FrameImageOptions {
  readonly assetPack?: AssetPack;
  /** Integer nearest-neighbor enlargement of source pixels, 1..8. Density does not change extraction. */
  readonly scale?: number;
}
/** Common image decoder for the renderer and independent canvas extraction. */
export function loadAssetPage(page:{src:string;width?:number;height?:number}):Promise<HTMLImageElement>{
  return new Promise((resolve,reject)=>{
    const image=new Image();
    if(/^https?:\/\//i.test(page.src))image.crossOrigin="anonymous";
    image.onload=()=>{
      if(page.width!==undefined&&(image.naturalWidth!==page.width||image.naturalHeight!==page.height)){
        reject(new Error("Asset page dimensions do not match manifest"));return;
      }
      resolve(image);
    };
    image.onerror=()=>reject(new Error("Cannot load asset page"));
    image.src=page.src;
  });
}
/** Exact atlas rectangle, including transparent padding; no WebGL or scene required. */
export async function renderFrame(name:string,{assetPack={version:1},scale=1}:FrameImageOptions={}):Promise<HTMLCanvasElement>{
  if(!Number.isInteger(scale)||scale<1||scale>8)throw new RangeError("Frame scale must be an integer from 1 to 8");
  const assets=createAssets(defineAssetPack(assetPack)),f=assets.resolve(name);
  const w=f.width*scale,h=f.height*scale;
  if(w>4096||h>4096||w*h>16777216)throw new RangeError("Frame image exceeds canvas size limit");
  if(typeof document==="undefined"||typeof Image==="undefined")throw new Error("renderFrame requires a browser DOM");
  const image=await loadAssetPage(assets.pages[f.page]!);
  if(f.x+f.width>image.naturalWidth||f.y+f.height>image.naturalHeight)throw new Error("Frame exceeds decoded image");
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const context=canvas.getContext("2d");if(!context)throw new Error("Canvas 2D unavailable");
  context.imageSmoothingEnabled=false;
  context.drawImage(image,f.x,f.y,f.width,f.height,0,0,w,h);
  return canvas;
}
