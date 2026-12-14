import * as PIXI from "pixi.js";
import { BiomeRenderer, type LODMode, type Scene } from "biomerenderer";

const scene: Scene = {
  width: 10, height: 8, biome: "prairie", seed: 42, label: "Reference scene",
  regions: [
    { x: 0, y: 0, width: 3, height: 4, biome: "foret" },
    { x: 7, y: 0, width: 3, height: 8, biome: "lac" },
  ],
  cells: [
    { x: 3, y: 2, layers: { pfas: 8 }, objects: ["plantes"], label: "id:one" },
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
let renderer: BiomeRenderer | null = null;
const original = JSON.stringify(scene);

function updateStatus() {
  if (!renderer) return;
  const stats = renderer.getPerformance();
  status.textContent = stats.backend + " · " + stats.renderer + " · LOD " + renderer.getLOD()?.level
    + " · input unchanged: " + (JSON.stringify(scene) === original);
}
function destroy() {
  renderer?.destroy();
  renderer = null;
  create.disabled = false;
  dispose.disabled = fit.disabled = lod.disabled = true;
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
    renderer.setScene(scene, { lod: "auto", layerStyle: "zones", ambientEffects: true, lodTransitionMs: 180 });
    renderer.on("lodChange", updateStatus);
    renderer.on("cameraChange", updateStatus);
    lod.value = "auto";
    dispose.disabled = fit.disabled = lod.disabled = false;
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
void mount();
