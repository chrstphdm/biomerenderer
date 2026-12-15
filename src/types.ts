/** Presentation-only contract; logical IDs are validated against the instance catalogue. */
export type ReferenceBiomeId = "prairie" | "champ" | "foret" | "mer" | "lac" | "sol";
export type ReferenceLayerId = "microplastiques" | "hydrocarbures" | "metaux" | "solvants" | "pfas";
export type ReferenceObjectId = "bacteries" | "champignons" | "plantes";
export type BiomeId = string;
export type LayerId = string;
export type ObjectId = string;
export interface VisualCatalog {
  readonly defaultBiome: BiomeId;
  readonly biomes: Readonly<Record<BiomeId, Readonly<{label:string; sprite:string}>>>;
  readonly layers: Readonly<Record<LayerId, Readonly<{label:string; sprite:string; color:string; markerDensity?:"all"|"sparse"; ambient?:boolean; material?:string; materialSides?:boolean; materialCorners?:boolean}>>>;
  readonly objects: Readonly<Record<ObjectId, Readonly<{label:string; sprite:string}>>>;
}
export type LayerValues = Readonly<Partial<Record<LayerId, number>>>;
export type Point = Readonly<{ x: number; y: number }>;
export interface SceneCell extends Point {
  readonly biome?: BiomeId;
  readonly layers?: LayerValues;
  readonly objects?: readonly ObjectId[];
  readonly decoration?: "auto" | "full" | "compact" | "none";
  readonly highlight?: boolean;
  readonly effect?: "pulse" | "none";
  readonly label?: string;
}
export interface Region extends Point {
  readonly width: number;
  readonly height: number;
  readonly biome: BiomeId;
}
export interface Scene {
  readonly width?: number;
  readonly height?: number;
  readonly biome?: BiomeId;
  readonly seed?: number;
  readonly label?: string;
  readonly shape?: readonly string[];
  readonly regions?: readonly Region[];
  readonly cells?: readonly SceneCell[];
}
export type LODLevel = 0 | 1 | 2 | 3;
export type LODMode = LODLevel | "auto" | false;
export type Aggregation = "presence" | "sum";
export interface RenderOptions {
  readonly layerStyle?: "zones" | "map" | "stacks";
  readonly layerFilter?: readonly LayerId[];
  readonly tintReferences?: LayerValues;
  /** Optional linear relative symbol size at LOD 0 in zones style; independent of tint. */
  readonly symbolScale?: Readonly<{mode:"value";reference?:LayerValues}>;
  readonly tintOpacity?: number;
  readonly tintFloor?: number;
  /** Material mode uses declared texture frames on explicitly occupied cells only. */
  readonly surfaceTint?: "off" | "blend" | "segments" | "material";
  readonly stackMode?: "blocks" | "volume";
  readonly maxStacks?: number;
  readonly lod?: LODMode;
  /** Sum only if the caller explicitly establishes additive units. */
  readonly lodAggregate?: Aggregation;
  readonly zoneFusion?: boolean;
  readonly organicEdges?: boolean;
  readonly ambientEffects?: boolean;
  readonly hoverHighlight?: boolean;
  readonly lodTransitionMs?: number;
  readonly animate?: boolean;
  readonly transitions?: boolean;
  readonly grid?: boolean;
  readonly shadows?: boolean;
  readonly labels?: boolean;
  readonly culling?: boolean;
  readonly keepCamera?: boolean;
}
export interface CameraOptions {
  readonly minZoom?: number;
  readonly maxZoom?: number;
  readonly padding?: number;
  readonly visibleMargin?: number;
}
export interface CameraState extends Point {
  readonly scale: number;
  readonly width: number;
  readonly height: number;
  readonly minZoom: number;
  readonly maxZoom: number;
  readonly fitted: boolean;
}
export interface GroupSummary extends Point {
  readonly size: number;
  readonly activeCells: number;
  readonly biomes: Readonly<Partial<Record<BiomeId, number>>>;
  readonly layers: Readonly<Partial<Record<LayerId, Readonly<{ cells: number; total?: string }>>>>;
  readonly objectCounts: Readonly<Partial<Record<ObjectId, number>>>;
  readonly aggregation: Aggregation;
}
export interface CellSnapshot extends Point {
  readonly biome: BiomeId;
  readonly layers: LayerValues;
  readonly objects: readonly ObjectId[];
  readonly label: string;
  readonly group?: GroupSummary;
}
export interface LODState {
  readonly level: LODLevel;
  readonly blockSize: number;
  readonly groups: number;
  readonly draws: number;
  readonly aggregation: Aggregation;
}
/** Replace an entire explicit cell override, or restore its inherited defaults. */
export type CellUpdate =
  | { readonly op: "replace"; readonly cell: SceneCell }
  | ({ readonly op: "reset" } & Point);
export interface ReconcileStats {
  readonly reused: number;
  readonly created: number;
  readonly discarded: number;
}
export interface RenderStats {
  /** Display objects reconciled by the last effective cell update; null after setScene. */
  readonly lastPatch: ReconcileStats | null;
  readonly compileMs: number;
  /** CPU-side duration, not GPU completion time or FPS. */
  readonly renderMs: number;
  readonly draws: number;
  readonly visible: number;
  readonly textures: number;
  readonly culling?: boolean;
  readonly backend: "PixiJS";
  readonly renderer: string;
}
export interface RendererEvents {
  cellClick: CellSnapshot | null;
  cellHover: CellSnapshot | null;
  cameraChange: CameraState;
  lodChange: LODState;
}
export interface CreateOptions {
  readonly container: HTMLElement;
  /** Explicitly inject the installed PixiJS 8.23.0 module. No CDN/global fallback. */
  readonly pixi: unknown;
  readonly background?: string;
  readonly camera?: CameraOptions;
  readonly catalog?: VisualCatalog;
  readonly assetPack?: AssetPack;
}
export interface SceneInspection {
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly origin: Point;
  readonly activeCells: number;
  readonly cells: readonly CellSnapshot[];
}

/** Image pages are supplied by the host; dimensions are checked on decode. */
export interface AssetPage { readonly src:string; readonly width:number; readonly height:number; }
/** Source rectangle and anchor are physical pixels. Density defaults to 1. */
export interface AssetFrame extends Point {
  readonly page:number; readonly width:number; readonly height:number; readonly anchor:Point;
  /** Physical pixels per world unit; all frame dimensions and anchor must be divisible by it. */
  readonly density?:1|2|4;
}
export interface AssetPack {
  readonly version:1;
  readonly pages?:readonly AssetPage[];
  readonly frames?:Readonly<Record<string,AssetFrame>>;
  readonly families?:Readonly<{
    biomes?:Readonly<Record<string,ReferenceBiomeId>>;
    layers?:Readonly<Record<string,ReferenceLayerId>>;
    objects?:Readonly<Record<string,ReferenceObjectId>>;
  }>;
}
