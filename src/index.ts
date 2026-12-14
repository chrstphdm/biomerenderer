import type { AssetPack, BiomeId, CameraState, CellSnapshot, CreateOptions, GroupSummary, LayerId, LayerValues, LODMode, LODState, ObjectId, Point, RendererEvents, RenderOptions, RenderStats, Scene, SceneInspection, VisualCatalog } from "./types.js";
export type * from "./types.js";
import { builtInCatalog, defineCatalog } from "./catalog.js";
export { builtInCatalog, defineCatalog } from "./catalog.js";
import { createAssets, defineAssetPack } from "./assets.js";
export { defineAssetPack, inspectAssetFrame, type ResolvedFrame } from "./assets.js";
type Assets = ReturnType<typeof createAssets>;

// Private runtime derived from V5.9; the reference prototype stays unchanged.
declare function require(path: string): unknown;
type LegacyGroup = Omit<GroupSummary, "layers" | "objectCounts"> & {
  categories: GroupSummary["layers"]; agentCounts: GroupSummary["objectCounts"];
};
type LegacyCell = Omit<CellSnapshot, "layers" | "objects" | "group"> & {
  pollutants: LayerValues; agents: readonly ObjectId[]; group?: LegacyGroup;
};
interface LegacyPlan {
  label: string; width: number; height: number; origin: Point; hits: LegacyCell[];
}
interface LegacyRenderer {
  setScene(scene: unknown, options: unknown): unknown;
  fitToView(): unknown;
  getCamera(): CameraState;
  setCamera(state: Partial<Pick<CameraState, "x" | "y" | "scale">>): unknown;
  zoomAt(factor: number, x?: number, y?: number): unknown;
  panBy(dx: number, dy: number): unknown;
  centerOn(x: number, y: number): unknown;
  screenToWorld(x: number, y: number): Point;
  worldToScreen(x: number, y: number): Point;
  setLOD(mode: LODMode): unknown;
  getLOD(): LODState | null;
  setCulling(enabled: boolean): unknown;
  getPerformance(): RenderStats;
  on(name: string, callback: (data: unknown) => void): () => void;
  destroy(): void;
}
type SceneEngine = {
  compileScene(scene: unknown, options: unknown): LegacyPlan;
  catalog: {
    biomes: Readonly<Record<BiomeId, string>>;
    pollutants: Readonly<Record<LayerId, string>>;
    agents: Readonly<Record<ObjectId, string>>;
  };
};
type LODEngine = { validate(options: unknown): unknown };
const createSceneEngine = require("./internal/scene.js") as (catalog: VisualCatalog, assets?: Assets) => SceneEngine;
const createEffects = require("./internal/effects.js") as (catalog: VisualCatalog, assets?: Assets) => unknown;
const createLOD = require("./internal/lod.js") as (scene: SceneEngine,effects: unknown) => LODEngine;
const createBackend = require("./internal/renderer.js") as (scene: SceneEngine,lod: LODEngine,effects: unknown,assets: Assets) => {create(options: unknown): Promise<LegacyRenderer>};
function runtime(catalog: VisualCatalog,pack:AssetPack) {
  const assets=createAssets(pack);
  const scene=createSceneEngine(catalog,assets);
  const effects=createEffects(catalog,assets);
  const lod=createLOD(scene,effects);
  return {scene,lod,backend:createBackend(scene,lod,effects,assets)};
}

export const API_VERSION = "6.1.0-alpha.0";
export const PIXI_VERSION = "8.23.0";
const reference = createSceneEngine(builtInCatalog).catalog;
export const referenceCatalog = Object.freeze({biomes:reference.biomes,layers:reference.pollutants,objects:reference.agents});

function legacyScene(scene: Scene) {
  const copy = structuredClone(scene);
  return { ...copy, cells: copy.cells?.map(cell => {
    if ("pollutants" in cell || "agents" in cell) throw new TypeError("Use layers and objects in the V6 scene contract");
    const { layers, objects, ...fields } = cell;
    return { ...fields, pollutants: layers ?? {}, agents: objects ?? [] };
  }) };
}
function legacyOptions(options: RenderOptions, lodEngine: LODEngine) {
  const copy = structuredClone(options);
  if ("pollutants" in copy || "pollutionStyle" in copy || "pollutantFilter" in copy) throw new TypeError("Use layerStyle and layerFilter in the V6 options contract");
  const { layerStyle, layerFilter, ...fields } = copy;
  const result = { ...fields, pollutionStyle: layerStyle, pollutantFilter: layerFilter };
  lodEngine.validate(result);
  return result;
}
function cellSnapshot(cell: LegacyCell): CellSnapshot {
  const { x, y, biome, label, pollutants, agents, group } = cell;
  const base = { x, y, biome, label, layers: { ...pollutants }, objects: [...agents] };
  if (!group) return base;
  const { categories, agentCounts, ...rest } = group;
  return { ...base, group: { ...structuredClone(rest), layers: structuredClone(categories), objectCounts: { ...agentCounts } } };
}

/** Pure inspection without DOM/GPU. Dimensions are world units, not cell counts. */
export function inspectScene(scene: Scene, options: RenderOptions = {}, catalog: VisualCatalog = builtInCatalog,assetPack:AssetPack={version:1}): SceneInspection {
  const pack=defineAssetPack(assetPack);
  const engine=runtime(defineCatalog(catalog,pack),pack);
  const plan = engine.scene.compileScene(legacyScene(scene), legacyOptions(options,engine.lod));
  return { label: plan.label, width: plan.width, height: plan.height, origin: { ...plan.origin },
    activeCells: plan.hits.length, cells: plan.hits.map(cellSnapshot) };
}

/** The host owns the data and the container. Renderer operations never mutate them. */
export class BiomeRenderer {
  #disposed = false;
  readonly #engine: LegacyRenderer;
  readonly #lod: LODEngine;
  readonly catalog: VisualCatalog;
  private constructor(engine: LegacyRenderer,lod: LODEngine,catalog: VisualCatalog) { this.#engine = engine; this.#lod = lod; this.catalog = catalog; }
  static async create({ container, pixi, background, camera, catalog = builtInCatalog,assetPack={version:1} }: CreateOptions): Promise<BiomeRenderer> {
    if (!container) throw new TypeError("A container is required");
    const module = pixi as { VERSION?: unknown; Application?: unknown } | null | undefined;
    if (module?.VERSION !== PIXI_VERSION || typeof module.Application !== "function") {
      throw new TypeError("Explicit PixiJS " + PIXI_VERSION + " module required");
    }
    const pack=defineAssetPack(assetPack);
    const snapshot=defineCatalog(catalog,pack);
    const {backend,lod}=runtime(snapshot,pack);
    const engine = await backend.create({ container, PIXI: pixi, background, camera: camera && { ...camera } });
    return new BiomeRenderer(engine,lod,snapshot);
  }
  #live(): LegacyRenderer {
    if (this.#disposed) throw new Error("BiomeRenderer has been destroyed");
    return this.#engine;
  }
  setScene(scene: Scene, options: RenderOptions = {}): this {
    this.#live().setScene(legacyScene(scene), legacyOptions(options,this.#lod)); return this;
  }
  fitToView(): this { this.#live().fitToView(); return this; }
  getCamera(): CameraState { return this.#live().getCamera(); }
  setCamera(state: Partial<Pick<CameraState, "x" | "y" | "scale">>): this { this.#live().setCamera(state); return this; }
  zoomAt(factor: number, x?: number, y?: number): this { this.#live().zoomAt(factor, x, y); return this; }
  panBy(dx: number, dy: number): this { this.#live().panBy(dx, dy); return this; }
  centerOn(x: number, y: number): this { this.#live().centerOn(x, y); return this; }
  screenToWorld(x: number, y: number): Point { return this.#live().screenToWorld(x, y); }
  worldToScreen(x: number, y: number): Point { return this.#live().worldToScreen(x, y); }
  setLOD(mode: LODMode): this { this.#live().setLOD(mode); return this; }
  getLOD(): LODState | null { return this.#live().getLOD(); }
  setCulling(enabled: boolean): this { this.#live().setCulling(enabled); return this; }
  getPerformance(): RenderStats { return this.#live().getPerformance(); }
  on<K extends keyof RendererEvents>(name: K, callback: (event: RendererEvents[K]) => void): () => void {
    return this.#live().on(name, raw => {
      if (this.#disposed) return;
      const snapshot = name === "cellClick" || name === "cellHover"
        ? raw === null ? null : cellSnapshot(raw as LegacyCell)
        : structuredClone(raw);
      callback(snapshot as RendererEvents[K]);
    });
  }
  destroy(): void {
    if (this.#disposed) return;
    this.#disposed = true;
    this.#engine.destroy();
  }
}
