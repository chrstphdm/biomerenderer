import * as PIXI from "pixi.js";
import { kitchenPack } from "./kitchen-pack.js";
import { BiomeRenderer, defineCatalog, renderFrame, type LODMode, type Scene } from "biomerenderer";

const scene: Scene = {
  width: 10, height: 8, biome: "prairie", seed: 42, label: "Reference scene",
  regions: [
    { x: 0, y: 0, width: 3, height: 4, biome: "foret" },
    { x: 7, y: 0, width: 3, height: 8, biome: "lac" },
  ],
  cells: [
    { x: 3, y: 2, layers: { pfas: 8 }, objects: ["plantes"], label: "id:one", effect:"pulse" },
    { x: 3, y: 3, layers: { metaux: 2, solvants: 5 }, label: "id:two" },
    { x: 4, y: 3, layers: { solvants: 4 } },
    { x: 5, y: 3, layers: { hydrocarbures: 6, microplastiques: 2 } },
  ],
};
const container = document.querySelector<HTMLElement>("#map")!;
const status = document.querySelector<HTMLOutputElement>("#status")!;
const selection = document.querySelector<HTMLPreElement>("#selection")!;
const create = document.querySelector<HTMLButtonElement>("#create")!;
const dispose = document.querySelector<HTMLButtonElement>("#destroy")!;
const fit = document.querySelector<HTMLButtonElement>("#fit")!;
const lod = document.querySelector<HTMLSelectElement>("#lod")!;
const patch = document.querySelector<HTMLButtonElement>("#patch")!;
let reduced = false;
let renderer: BiomeRenderer | null = null;
const original = JSON.stringify(scene);

function updateStatus() {
  if (!renderer) return;
  const stats = renderer.getPerformance();
  status.textContent = stats.backend + " · " + stats.renderer + " · LOD " + renderer.getLOD()?.level
    + " · input unchanged: " + (JSON.stringify(scene) === original)
    + (stats.lastPatch ? " · last patch: "+stats.lastPatch.reused+" reused, "+stats.lastPatch.created+" created, "+stats.lastPatch.discarded+" discarded" : "");
}
function destroy() {
  renderer?.destroy();
  renderer = null;
  create.disabled = false;
  dispose.disabled = fit.disabled = lod.disabled = patch.disabled = true;
  reduced = false;
  status.textContent = "Destroyed · canvases: " + container.querySelectorAll("canvas").length;
  selection.textContent = "Click a cell.";
}
async function mount() {
  if (renderer) return;
  create.disabled = true;
  status.textContent = "Initializing PixiJS…";
  try {
    renderer = await BiomeRenderer.create({ container, pixi: PIXI });
    renderer.on("cellClick", (cell) => {
      selection.textContent = cell ? JSON.stringify(cell, null, 2) : "No active cell.";
      updateStatus();
    });
    renderer.setScene(scene, { lod: "auto", layerStyle: "zones", ambientEffects: true, animate:true, symbolScale:{mode:"value",reference:{pfas:8}}, lodTransitionMs: 180 });
    renderer.on("lodChange", updateStatus);
    renderer.on("cameraChange", updateStatus);
    lod.value = "auto";
    dispose.disabled = fit.disabled = lod.disabled = patch.disabled = false;
    updateStatus();
  } catch (error) {
    destroy();
    status.textContent = "Initialization failed: " + String(error);
    console.error(error);
  }
}
create.onclick = () => { void mount(); };
dispose.onclick = destroy;
fit.onclick = () => { renderer?.fitToView(); updateStatus(); };
lod.onchange = () => {
  const mode: LODMode = lod.value === "auto" ? "auto" : Number(lod.value) as 0 | 1 | 2 | 3;
  renderer?.setLOD(mode);
  updateStatus();
};
patch.onclick=()=>{
  if(!renderer)return;
  reduced=!reduced;
  renderer.updateCells([{op:"replace",cell:{x:3,y:2,layers:{pfas:reduced?2:8},objects:["plantes"],label:"id:one",effect:"pulse"}}]);
  updateStatus();
};
void mount();

const customCatalog = defineCatalog({
  defaultBiome: "counter",
  biomes: {
    counter: { label: "Counter", sprite: "sol" },
    table: { label: "Table", sprite: "champ" },
  },
  layers: {
    sauce: { label: "Sauce", sprite: "sauce-art", color: "#b83224" },
    dough: { label: "Dough", sprite: "solvants", color: "#e5bf86" },
  },
  objects: { ingredient: { label: "Ingredient", sprite: "carrot-art" } },
},kitchenPack);
const customScene: Scene = {
  width: 7, height: 5, label: "Logical kitchen catalogue",
  regions: [{x:4,y:0,width:3,height:5,biome:"table"}],
  cells: [
    {x:1,y:1,layers:{sauce:4,dough:7},objects:["ingredient"],label:"recipe:one"},
    {x:2,y:1,layers:{sauce:2}},
    {x:3,y:2,layers:{dough:5}},
  ],
};
const customOriginal = JSON.stringify(customScene);
const customContainer = document.querySelector<HTMLElement>("#custom-map")!;
const customStatus = document.querySelector<HTMLOutputElement>("#custom-status")!;
const customSelection = document.querySelector<HTMLPreElement>("#custom-selection")!;
const customCreate = document.querySelector<HTMLButtonElement>("#custom-create")!;
const customDestroy = document.querySelector<HTMLButtonElement>("#custom-destroy")!;
const customFilter = document.querySelector<HTMLSelectElement>("#custom-filter")!;
let custom: BiomeRenderer | null = null;
function customDraw(keepCamera = false) {
  if (!custom) return;
  const filter = customFilter.value;
  custom.setScene(customScene, { layerStyle:"zones", lod:"auto", keepCamera, labels:true,
    ...(filter === "all" ? {} : {layerFilter:[filter]}) });
  customStatus.textContent = "PixiJS · logical layers: sauce, dough · input unchanged: " +
    (JSON.stringify(customScene) === customOriginal);
}
function removeCustom() {
  custom?.destroy(); custom = null;
  customCreate.disabled = false;
  customDestroy.disabled = customFilter.disabled = true;
  customStatus.textContent = "Destroyed · canvases: " + customContainer.querySelectorAll("canvas").length;
}
async function mountCustom() {
  if (custom) return;
  customCreate.disabled = true;
  customStatus.textContent = "Initializing PixiJS…";
  try {
    custom = await BiomeRenderer.create({container:customContainer,pixi:PIXI,catalog:customCatalog,assetPack:kitchenPack});
    custom.on("cellClick",cell=>{customSelection.textContent=cell?JSON.stringify(cell,null,2):"No active cell.";});
    customDraw();
    customDestroy.disabled = customFilter.disabled = false;
  } catch (error) { removeCustom(); customStatus.textContent = "Initialization failed: "+String(error); console.error(error); }
}
customCreate.onclick=()=>{void mountCustom();};
customDestroy.onclick=removeCustom;
customFilter.onchange=()=>customDraw(true);
void mountCustom();

// Legends use the actual atlas image, without an extra GPU renderer.
async function legend(){
 const list=document.querySelector<HTMLElement>("#legend")!;
 for(const [label,name,assetPack] of [["PFAS","symbol/pfas",undefined],["Metals","symbol/metaux",undefined],["Sauce","symbol/sauce-art",kitchenPack]] as const){
  const item=document.createElement("span");item.textContent=label+" ";list.append(item);
  try{const canvas=await renderFrame(name,{scale:1,...(assetPack?{assetPack}:{})});canvas.setAttribute("aria-hidden","true");item.prepend(canvas);}catch(error){item.append(String(error));}
 }
}
void legend();

import "./density.js";

import "./material.js";
