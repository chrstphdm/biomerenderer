import type { VisualCatalog, ReferenceBiomeId, ReferenceLayerId, ReferenceObjectId } from "./types.js";

const biomeSprites = ["prairie", "champ", "foret", "mer", "lac", "sol"] as const;
const layerSprites = ["microplastiques", "hydrocarbures", "metaux", "solvants", "pfas"] as const;
const objectSprites = ["bacteries", "champignons", "plantes"] as const;
const effectSprites = ["hydrocarbures", "metaux", "pfas"];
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
export function defineCatalog(input: VisualCatalog): VisualCatalog {
  record(input,"catalog");
  const biomes = Object.fromEntries(entries(input.biomes,"biomes",64).map(([key,def]) => {
    if (!biomeSprites.includes(def.sprite as ReferenceBiomeId)) throw new TypeError("Unknown biome sprite: " + String(def.sprite));
    return [key,Object.freeze({label:def.label as string,sprite:def.sprite as ReferenceBiomeId})];
  }));
  const layers = Object.fromEntries(entries(input.layers,"layers",5).map(([key,def]) => {
    if (!layerSprites.includes(def.sprite as ReferenceLayerId)) throw new TypeError("Unknown layer sprite: " + String(def.sprite));
    if (typeof def.color !== "string" || !/^#[0-9a-f]{6}$/i.test(def.color)) throw new TypeError("Invalid layer tint: " + key);
    if (def.markerDensity !== undefined && def.markerDensity !== "all" && def.markerDensity !== "sparse") throw new TypeError("Invalid marker density: " + key);
    if (def.ambient !== undefined && typeof def.ambient !== "boolean") throw new TypeError("Invalid ambient flag: " + key);
    if (def.ambient === true && !effectSprites.includes(def.sprite as string)) throw new TypeError("No ambient sprite for " + key);
    return [key,Object.freeze({label:def.label as string,sprite:def.sprite as ReferenceLayerId,color:def.color,markerDensity:(def.markerDensity ?? "all") as "all"|"sparse",ambient:def.ambient === true})];
  }));
  const objects = Object.fromEntries(entries(input.objects,"objects",64).map(([key,def]) => {
    if (!objectSprites.includes(def.sprite as ReferenceObjectId)) throw new TypeError("Unknown object sprite: " + String(def.sprite));
    return [key,Object.freeze({label:def.label as string,sprite:def.sprite as ReferenceObjectId})];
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
