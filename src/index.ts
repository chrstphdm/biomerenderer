import type { BiomeId, CameraState, CellSnapshot, CreateOptions, GroupSummary, LayerId, LayerValues, LODMode, LODState, ObjectId, Point, RendererEvents, RenderOptions, RenderStats, Scene, SceneInspection } from "./types.js";
export type * from "./types.js";

// Only this bridge knows the frozen V5.9 implementation. The build copies
// the exact runtime modules into dist/internal, not the experimental demos.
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
const sceneEngine = require("./internal/scene.js") as {
  compileScene(scene: unknown, options: unknown): LegacyPlan;
  catalog: {
    biomes: Readonly<Record<BiomeId, string>>;
    pollutants: Readonly<Record<LayerId, string>>;
    agents: Readonly<Record<ObjectId, string>>;
  };
};
const lodEngine = require("./internal/lod.js") as { validate(options: unknown): unknown };
const backend = require("./internal/renderer.js") as {
  create(options: unknown): Promise<LegacyRenderer>;
};

export const API_VERSION = "6.0.0-alpha.0";
export const PIXI_VERSION = "8.23.0";
export const referenceCatalog = Object.freeze({
  biomes: sceneEngine.catalog.biomes,
  layers: sceneEngine.catalog.pollutants,
  objects: sceneEngine.catalog.agents,
});

function legacyScene(scene: Scene) {
  const copy = structuredClone(scene);
  return { ...copy, cells: copy.cells?.map(cell => {
    if ("pollutants" in cell || "agents" in cell) throw new TypeError("Use layers and objects in the V6 scene contract");
    const { layers, objects, ...fields } = cell;
    return { ...fields, pollutants: layers ?? {}, agents: objects ?? [] };
  }) };
}
function legacyOptions(options: RenderOptions) {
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
export function inspectScene(scene: Scene, options: RenderOptions = {}): SceneInspection {
  const plan = sceneEngine.compileScene(legacyScene(scene), legacyOptions(options));
  return { label: plan.label, width: plan.width, height: plan.height, origin: { ...plan.origin },
    activeCells: plan.hits.length, cells: plan.hits.map(cellSnapshot) };
}

/** The host owns the data and the container. Renderer operations never mutate them. */
export class BiomeRenderer {
  #disposed = false;
  readonly #engine: LegacyRenderer;
  private constructor(engine: LegacyRenderer) { this.#engine = engine; }
  static async create({ container, pixi, background, camera }: CreateOptions): Promise<BiomeRenderer> {
    if (!container) throw new TypeError("A container is required");
    const module = pixi as { VERSION?: unknown; Application?: unknown } | null | undefined;
    if (module?.VERSION !== PIXI_VERSION || typeof module.Application !== "function") {
      throw new TypeError("Explicit PixiJS " + PIXI_VERSION + " module required");
    }
    const engine = await backend.create({ container, PIXI: pixi, background, camera: camera && { ...camera } });
    return new BiomeRenderer(engine);
  }
  #live(): LegacyRenderer {
    if (this.#disposed) throw new Error("BiomeRenderer has been destroyed");
    return this.#engine;
  }
  setScene(scene: Scene, options: RenderOptions = {}): this {
    this.#live().setScene(legacyScene(scene), legacyOptions(options)); return this;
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
