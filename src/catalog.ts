import type { AssetPack, VisualCatalog } from "./types.js";
import { createAssets, defineAssetPack, materialMasks } from "./assets.js";
function record(value: unknown, name: string): asserts value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) throw new TypeError(name + " must be an object");
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) throw new TypeError(name + " must be a plain object");
}
function id(value: string) {
  if (!/^[a-z][a-z0-9_-]{0,63}$/.test(value) || Object.hasOwn(Object.prototype, value)) throw new TypeError("Invalid catalogue identifier: " + value);
}
function label(value: unknown) {
  if (typeof value !== "string" || value.trim().length === 0) throw new TypeError("Catalogue label must be a non-empty string");
}
function entries(value: unknown, name: string, max: number) {
  record(value,name);
  const items = Object.entries(value);
  if (items.length > max) throw new RangeError(name + " supports at most " + max + " definitions");
  for (const [key,def] of items) { id(key); record(def,name + "." + key); label(def.label); }
  return items as [string,Record<string,unknown>][];
}

/** Validate and copy only supported properties; a renderer owns this immutable snapshot. */
export function defineCatalog(input: VisualCatalog, pack:AssetPack={version:1}): VisualCatalog {
  const assets=createAssets(defineAssetPack(pack));
  record(input,"catalog");
  const biomes = Object.fromEntries(entries(input.biomes,"biomes",64).map(([key,def]) => {
    if (!assets.hasFamily("biomes",def.sprite)) throw new TypeError("Unknown biome sprite: " + String(def.sprite));
    return [key,Object.freeze({label:def.label as string,sprite:def.sprite as string})];
  }));
  const layers = Object.fromEntries(entries(input.layers,"layers",5).map(([key,def]) => {
    if (!assets.hasFamily("layers",def.sprite)) throw new TypeError("Unknown layer sprite: " + String(def.sprite));
    if (typeof def.color !== "string" || !/^#[0-9a-f]{6}$/i.test(def.color)) throw new TypeError("Invalid layer tint: " + key);
    if (def.markerDensity !== undefined && def.markerDensity !== "all" && def.markerDensity !== "sparse") throw new TypeError("Invalid marker density: " + key);
    if (def.ambient !== undefined && typeof def.ambient !== "boolean") throw new TypeError("Invalid ambient flag: " + key);
    if (def.ambient === true && !assets.has("effect/"+String(def.sprite))) throw new TypeError("No ambient sprite for " + key);
    if(def.material!==undefined){
      if(typeof def.material!=="string")throw new TypeError("Invalid material identifier: "+key);
      id(def.material);
      for(let mask=0;mask<16;mask++)if(!assets.has("material/"+def.material+"/"+mask))throw new TypeError("Missing material frame: "+def.material+"/"+mask);
    }
    if(def.materialCorners!==undefined&&typeof def.materialCorners!=="boolean")throw new TypeError("Invalid material corners flag: "+key);
    if(def.materialCorners===true){
      if(def.material===undefined)throw new TypeError("Material corners require material: "+key);
      for(const mask of materialMasks)if(!assets.has("material/"+def.material+"/"+mask))throw new TypeError("Missing material frame: "+def.material+"/"+mask);
    }
    if(def.materialSides!==undefined&&typeof def.materialSides!=="boolean")throw new TypeError("Invalid material sides flag: "+key);
    if(def.materialSides===true){
      if(def.material===undefined)throw new TypeError("Material sides require material: "+key);
      for(const face of ["x","y"])if(!assets.has("material-side/"+def.material+"/"+face))throw new TypeError("Missing material side frame: "+def.material+"/"+face);
    }
    return [key,Object.freeze({label:def.label as string,sprite:def.sprite as string,color:def.color,...(def.materialCorners===undefined?{}:{materialCorners:def.materialCorners}),...(def.materialSides===undefined?{}:{materialSides:def.materialSides}),...(def.material===undefined?{}:{material:def.material}),markerDensity:(def.markerDensity ?? "all") as "all"|"sparse",ambient:def.ambient === true})];
  }));
  const objects = Object.fromEntries(entries(input.objects,"objects",64).map(([key,def]) => {
    if (!assets.hasFamily("objects",def.sprite)) throw new TypeError("Unknown object sprite: " + String(def.sprite));
    return [key,Object.freeze({label:def.label as string,sprite:def.sprite as string})];
  }));
  if (typeof input.defaultBiome !== "string" || !Object.hasOwn(biomes,input.defaultBiome)) throw new TypeError("Unknown default biome");
  return Object.freeze({defaultBiome:input.defaultBiome,biomes:Object.freeze(biomes),layers:Object.freeze(layers),objects:Object.freeze(objects)});
}

export const builtInCatalog = defineCatalog({
  defaultBiome:"prairie",
  biomes:{
    prairie:{label:"Prairie",sprite:"prairie"},champ:{label:"Champ",sprite:"champ"},
    foret:{label:"Forêt",sprite:"foret"},mer:{label:"Mer",sprite:"mer"},
    lac:{label:"Lac",sprite:"lac"},sol:{label:"Sol nu",sprite:"sol"},
  },
  layers:{
    microplastiques:{label:"Microplastiques",sprite:"microplastiques",color:"#f38cc9"},
    hydrocarbures:{label:"Hydrocarbures",sprite:"hydrocarbures",color:"#30334a",markerDensity:"sparse",ambient:true},
    metaux:{label:"Métaux lourds",sprite:"metaux",color:"#a9b5c8",markerDensity:"sparse",ambient:true},
    solvants:{label:"Solvants",sprite:"solvants",color:"#b66cf4"},
    pfas:{label:"PFAS",sprite:"pfas",color:"#c4f9ef",ambient:true},
  },
  objects:{
    bacteries:{label:"Bactéries",sprite:"bacteries"},champignons:{label:"Champignons",sprite:"champignons"},plantes:{label:"Plantes",sprite:"plantes"},
  },
});
