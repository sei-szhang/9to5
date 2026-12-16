import {
  BUILDING_DEFAULTS,
  type BookableAreaSpec,
  type BuildingSpec,
  type ConnectorSpec,
  type DoorSpec,
  type FloorSpec,
  type GameplayMarkers,
  type ObstacleSpec,
  type PoiSpec,
  type RestrictedAreaSpec,
  type RoomSpec,
  type TextItem,
  type WallSpec,
} from "../../core";
import type { ConnectorCandidate, FloorDraft } from "../../importer";

/** Default floor-to-floor height in the Floors step: 13 ft (doc 06 §3, step 1). */
export const DEFAULT_FLOOR_TO_FLOOR_M = 13 * 0.3048;

/** Element collections of a floor that the review tools edit. */
export interface FloorElements {
  readonly walls: readonly WallSpec[];
  readonly doors: readonly DoorSpec[];
  readonly rooms: readonly RoomSpec[];
  readonly pois: readonly PoiSpec[];
  readonly obstacles: readonly ObstacleSpec[];
  readonly bookableAreas: readonly BookableAreaSpec[];
  readonly restrictedAreas: readonly RestrictedAreaSpec[];
  readonly texts: readonly TextItem[];
}

/** Name of an element collection. */
export type CollectionName = keyof FloorElements;

/** Element type of a collection. */
export type ElementOf<C extends CollectionName> = FloorElements[C][number];

/** All collection names, in `FloorSpec` order. */
export const COLLECTIONS: readonly CollectionName[] = [
  "walls",
  "doors",
  "rooms",
  "pois",
  "obstacles",
  "bookableAreas",
  "restrictedAreas",
  "texts",
];

/**
 * One floor while it is being edited. Like `FloorSpec`, but the elevation is derived from the
 * floor order and floor-to-floor heights on save, and the importer's connector candidates are kept
 * for the Align & Link step. Coordinates are image pixels of the (cropped, normalized) source.
 */
export interface EditorFloor extends FloorElements {
  readonly id: string;
  readonly name: string;
  readonly level: number;
  /** Height from this floor to the next one up, in meters. */
  readonly floorToFloorM: number;
  readonly wallHeightM: number;
  readonly source: FloorSpec["source"];
  readonly transform: FloorSpec["transform"];
  readonly scaleEstimate: FloorSpec["scaleEstimate"];
  readonly connectorCandidates: readonly ConnectorCandidate[];
  /** True once extraction (or a copied preset) has filled the elements. */
  readonly extracted: boolean;
}

/** The building under construction in the editor (`EditorStore` state, doc 06 §4). */
export interface BuildingDraft {
  readonly id: string;
  readonly name: string;
  readonly createdAt: string;
  readonly profileId: string;
  readonly doorWidthM: number;
  readonly defaults: BuildingSpec["defaults"];
  readonly floors: readonly EditorFloor[];
  readonly connectors: readonly ConnectorSpec[];
  readonly markers: GameplayMarkers;
}

/** Empty markers. */
export function emptyMarkers(): GameplayMarkers {
  return { startDesks: [], npcHomes: {}, vendors: [], extra: {} };
}

/** A new, empty building. */
export function createDraft(id: string, name: string, createdAt: string): BuildingDraft {
  return {
    id,
    name,
    createdAt,
    profileId: "default",
    doorWidthM: BUILDING_DEFAULTS.doorWidthM,
    defaults: {
      wallHeightM: BUILDING_DEFAULTS.wallHeightM,
      floorToFloorM: DEFAULT_FLOOR_TO_FLOOR_M,
    },
    floors: [],
    connectors: [],
    markers: emptyMarkers(),
  };
}

const EMPTY_ELEMENTS: FloorElements = {
  walls: [],
  doors: [],
  rooms: [],
  pois: [],
  obstacles: [],
  bookableAreas: [],
  restrictedAreas: [],
  texts: [],
};

/** A floor added in the Floors step, before extraction. */
export function newFloor(
  draft: BuildingDraft,
  id: string,
  source: FloorSpec["source"],
): EditorFloor {
  const level = draft.floors.reduce((m, f) => Math.max(m, f.level), 0) + 1;
  return {
    id,
    name: `Floor ${level}`,
    level,
    floorToFloorM: draft.defaults.floorToFloorM,
    wallHeightM: draft.defaults.wallHeightM,
    source,
    transform: { metersPerPixel: 0.0381, rotationRad: 0, translateM: [0, 0] },
    scaleEstimate: { method: "manual", metersPerPixel: 0.0381, confidence: 0, samples: 0 },
    connectorCandidates: [],
    extracted: false,
    ...EMPTY_ELEMENTS,
  };
}

/** True for elements the user touched; extraction must not overwrite them silently (FR-EDT-09). */
export function isUserElement(e: { readonly origin: string }): boolean {
  return e.origin !== "auto";
}

/**
 * Merges a fresh extraction into a floor. Auto elements are replaced; elements the user edited or
 * added are kept unless `discardEdits` is set (FR-EDT-09). The scale estimate is taken from the
 * extraction unless the user set a manual or reference scale.
 */
export function applyExtraction(
  floor: EditorFloor,
  extracted: FloorDraft,
  discardEdits: boolean,
): EditorFloor {
  const merged = {} as Record<CollectionName, readonly unknown[]>;
  for (const c of COLLECTIONS) {
    const kept = discardEdits ? [] : floor[c].filter(isUserElement);
    const keptIds = new Set(kept.map((e) => e.id));
    merged[c] = [...extracted[c].filter((e) => !keptIds.has(e.id)), ...kept];
  }
  const userScale = floor.extracted && floor.scaleEstimate.method !== "door-leaf" && !discardEdits;
  const scaleEstimate = userScale ? floor.scaleEstimate : extracted.scaleEstimate;
  return {
    ...floor,
    ...(merged as unknown as FloorElements),
    source: { ...extracted.source, ...pickFileName(floor.source) },
    scaleEstimate,
    transform: { ...floor.transform, metersPerPixel: scaleEstimate.metersPerPixel },
    connectorCandidates: extracted.connectorCandidates,
    extracted: true,
  };
}

function pickFileName(source: FloorSpec["source"]): { fileName?: string } {
  return source.fileName === undefined ? {} : { fileName: source.fileName };
}

/** Number of user-edited elements on a floor (shown before a re-run, FR-EDT-09). */
export function countUserElements(floor: EditorFloor): number {
  return COLLECTIONS.reduce((n, c) => n + floor[c].filter(isUserElement).length, 0);
}

/**
 * Editor draft from a saved building or preset ("Copy preset into the editor", FR-EDT-11). Every
 * element is marked `auto`, so the copy starts like a fresh extraction.
 */
export function specToDraft(
  spec: BuildingSpec,
  id: string,
  name: string,
  now: string,
): BuildingDraft {
  const sorted = [...spec.floors].sort((a, b) => a.level - b.level);
  return {
    id,
    name,
    createdAt: now,
    profileId: spec.profileId,
    doorWidthM: spec.doorWidthM,
    defaults: spec.defaults,
    floors: sorted.map((f, i) => floorFromSpec(f, sorted[i + 1], spec)),
    connectors: spec.connectors,
    markers: spec.markers,
  };
}

function floorFromSpec(f: FloorSpec, next: FloorSpec | undefined, spec: BuildingSpec): EditorFloor {
  const auto = <T extends { origin: string }>(list: readonly T[]): T[] =>
    list.map((e) => ({ ...e, origin: "auto" }));
  return {
    id: f.id,
    name: f.name,
    level: f.level,
    floorToFloorM: next ? next.elevationM - f.elevationM : spec.defaults.floorToFloorM,
    wallHeightM: f.wallHeightM,
    source: f.source,
    transform: f.transform,
    scaleEstimate: f.scaleEstimate,
    walls: auto(f.walls),
    doors: auto(f.doors),
    rooms: auto(f.rooms),
    pois: auto(f.pois),
    obstacles: auto(f.obstacles),
    bookableAreas: auto(f.bookableAreas),
    restrictedAreas: auto(f.restrictedAreas),
    texts: auto(f.texts),
    connectorCandidates: spec.connectors.flatMap((c) =>
      c.stops
        .filter((s) => s.floorId === f.id)
        .map((s) => ({
          kind: c.kind,
          position: s.position,
          ...(s.poiId === undefined ? {} : { poiId: s.poiId }),
          confidence: 1,
        })),
    ),
    extracted: true,
  };
}
