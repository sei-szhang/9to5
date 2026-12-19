import { z } from "zod";
import { BUILDING_DEFAULTS, WORLD_SCALE_CONFIG } from "../config/app-config";
import {
  finite,
  idSchema,
  isoDateTime,
  polygonSchema,
  rectSchema,
  unitInterval,
  vec2Schema,
} from "./primitives";

/** Current `BuildingSpec` schema version (doc 03 §3). */
export const BUILDING_SCHEMA_VERSION = 2;

/** Room types (doc 03 §3). */
export const ROOM_TYPES = [
  "office",
  "conference",
  "hoteling",
  "open-work",
  "restroom",
  "kitchen",
  "break",
  "copy",
  "mail",
  "it",
  "storage",
  "lobby",
  "corridor",
  "stair",
  "elevator",
  "utility",
  "unknown",
] as const;

/** Point-of-interest kinds, one per badge glyph (doc 03 §3, doc 04). */
export const POI_KINDS = [
  "restroom",
  "water",
  "food",
  "appliance",
  "printer",
  "mail",
  "recycling",
  "seating",
  "workstation",
  "elevator",
  "stairs-up",
  "stairs-down",
  "exit",
  "information",
  "security",
  "credential",
  "warning",
  "bicycle",
  "service",
  "path",
  "unknown",
] as const;

/** Room type. */
export type RoomType = (typeof ROOM_TYPES)[number];
/** Point-of-interest kind. */
export type PoiKind = (typeof POI_KINDS)[number];

/** Provenance fields shared by every editable element (doc 03 §2). */
const elementMeta = {
  id: idSchema,
  origin: z.enum(["auto", "edited", "manual"]),
  confidence: unitInterval,
};

const positive = finite.refine((v) => v > 0, { error: "must be > 0" });

/** Wall centerline (`WallSpec`). */
export const wallSchema = z.strictObject({
  ...elementMeta,
  a: vec2Schema,
  b: vec2Schema,
  thicknessPx: positive,
  kind: z.enum(["exterior", "interior"]),
});

/** Door or leafless opening (`DoorSpec`). */
export const doorSchema = z.strictObject({
  ...elementMeta,
  kind: z.enum(["single", "double", "opening"]),
  center: vec2Schema,
  widthPx: positive,
  wallAngleRad: finite.refine((v) => v >= 0 && v < Math.PI + 1e-9, {
    error: "must be within [0, π)",
  }),
  swingSide: z.union([z.literal(1), z.literal(-1), z.literal(0)]),
  hinge: z.enum(["start", "end"]).optional(),
  leafLengthPx: positive.optional(),
  hostWallIds: z.array(idSchema),
  leadsOutside: z.boolean(),
  /** Secure (badge) door: a connected space is restricted (floorplan spec, SCR-030). */
  secure: z.boolean().optional(),
  /** Elevator car door: the connector id of the car it opens into (SCR-030). */
  elevatorId: idSchema.optional(),
});

/** Room polygon and labels (`RoomSpec`). */
export const roomSchema = z.strictObject({
  ...elementMeta,
  polygon: polygonSchema,
  label: z.string().max(40).optional(),
  name: z.string().max(120).optional(),
  type: z.enum(ROOM_TYPES),
  bookable: z.boolean(),
  restricted: z.boolean(),
  labelSource: z.enum(["ocr", "user"]).optional(),
});

/** Badge-derived point of interest (`PoiSpec`). */
export const poiSchema = z.strictObject({
  ...elementMeta,
  kind: z.enum(POI_KINDS),
  position: vec2Schema,
  roomId: idSchema.optional(),
});

/**
 * Column, shaft, stair treads or fixture (`ObstacleSpec`). `furnishing` is a Work Week furnishing
 * or coworker footprint: it blocks movement but is drawn by the furnishing layer (SCR-033).
 */
export const obstacleSchema = z.strictObject({
  ...elementMeta,
  kind: z.enum(["column", "shaft", "stair-treads", "fixture", "other", "furnishing"]),
  polygon: polygonSchema,
});

/** Bookable overlay (`BookableAreaSpec`); its color is status at capture, not room type. */
export const bookableAreaSchema = z.strictObject({
  ...elementMeta,
  polygon: polygonSchema,
  statusAtCapture: z.enum(["available", "booked"]),
  caption: z.string().max(120).optional(),
  captionTruncated: z.boolean(),
  roomId: idSchema.optional(),
});

/** Restricted area outline (`RestrictedAreaSpec`). */
export const restrictedAreaSchema = z.strictObject({ ...elementMeta, polygon: polygonSchema });

/** OCR result kept for re-labeling (`TextItem`). */
export const textItemSchema = z.strictObject({
  ...elementMeta,
  bbox: rectSchema,
  style: z.enum(["base", "overlay"]),
  text: z.string().max(200),
  rawText: z.string().max(400),
  ocrConfidence: unitInterval,
  pattern: z.enum(["room-number", "prefixed-number", "word", "area", "other"]).optional(),
});

/** How a floor's scale was obtained (`ScaleEstimate`). */
export const scaleEstimateSchema = z.strictObject({
  method: z.enum(["door-leaf", "reference", "manual"]),
  metersPerPixel: positive,
  confidence: unitInterval,
  samples: z.number().int().nonnegative(),
});

/** One floor (`FloorSpec`): geometry in image pixels plus the transform to plan meters. */
export const floorSchema = z.strictObject({
  id: idSchema,
  name: z.string().min(1).max(80),
  level: z.number().int(),
  elevationM: finite,
  wallHeightM: positive,
  source: z.strictObject({
    imageHash: z.string().min(1),
    widthPx: z.number().int().positive(),
    heightPx: z.number().int().positive(),
    fileName: z.string().max(260).optional(),
    crop: rectSchema.optional(),
  }),
  transform: z.strictObject({
    metersPerPixel: positive,
    rotationRad: finite,
    translateM: vec2Schema,
  }),
  scaleEstimate: scaleEstimateSchema,
  walls: z.array(wallSchema),
  doors: z.array(doorSchema),
  rooms: z.array(roomSchema),
  pois: z.array(poiSchema),
  obstacles: z.array(obstacleSchema),
  bookableAreas: z.array(bookableAreaSchema),
  restrictedAreas: z.array(restrictedAreaSchema),
  texts: z.array(textItemSchema),
});

/** Stairwell or elevator linking floors (`ConnectorSpec`). */
export const connectorSchema = z.strictObject({
  id: idSchema,
  kind: z.enum(["stairs", "elevator"]),
  name: z.string().min(1).max(80),
  stops: z
    .array(z.strictObject({ floorId: idSchema, position: vec2Schema, poiId: idSchema.optional() }))
    .min(1),
});

const placedOnFloor = z.strictObject({ floorId: idSchema, position: vec2Schema });
const roomRef = z.strictObject({ floorId: idSchema, roomId: idSchema });

/** Gameplay anchors (`GameplayMarkers`). `extra` is open for content packs (doc 13 §5). */
export const markersSchema = z.strictObject({
  spawn: placedOnFloor.optional(),
  startDesks: z.array(
    z.strictObject({ floorId: idSchema, poiId: idSchema.optional(), position: vec2Schema }),
  ),
  npcHomes: z.record(z.string(), placedOnFloor),
  vendors: z.array(
    z.strictObject({ floorId: idSchema, position: vec2Schema, kind: z.enum(["vending", "cafe"]) }),
  ),
  itRoom: roomRef.optional(),
  trainingRoom: roomRef.optional(),
  extra: z.record(
    z.string(),
    z.looseObject({
      floorId: idSchema,
      position: vec2Schema.optional(),
      roomId: idSchema.optional(),
      poiId: idSchema.optional(),
    }),
  ),
});

/** Complete persisted building (`BuildingSpec`, doc 03 §3). Strict: unknown fields are rejected. */
export const buildingSchema = z.strictObject({
  schemaVersion: z.literal(BUILDING_SCHEMA_VERSION),
  id: idSchema,
  name: z.string().min(1).max(120),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
  generator: z.strictObject({ app: z.literal("9to5"), version: z.string().min(1) }),
  profileId: idSchema,
  doorWidthM: positive.default(BUILDING_DEFAULTS.doorWidthM),
  defaults: z.strictObject({ wallHeightM: positive, floorToFloorM: positive }),
  /** Override of the derived world scale (doc 07 §1a); absent = auto. */
  worldScale: finite.min(1).max(WORLD_SCALE_CONFIG.maxWorldScale).optional(),
  floors: z.array(floorSchema).min(1),
  connectors: z.array(connectorSchema),
  markers: markersSchema,
});

/** Persisted building. */
export type BuildingSpec = z.infer<typeof buildingSchema>;
/** One floor of a building. */
export type FloorSpec = z.infer<typeof floorSchema>;
/** Wall. */
export type WallSpec = z.infer<typeof wallSchema>;
/** Door or opening. */
export type DoorSpec = z.infer<typeof doorSchema>;
/** Room. */
export type RoomSpec = z.infer<typeof roomSchema>;
/** Point of interest. */
export type PoiSpec = z.infer<typeof poiSchema>;
/** Obstacle. */
export type ObstacleSpec = z.infer<typeof obstacleSchema>;
/** Bookable area. */
export type BookableAreaSpec = z.infer<typeof bookableAreaSchema>;
/** Restricted area. */
export type RestrictedAreaSpec = z.infer<typeof restrictedAreaSchema>;
/** OCR text item. */
export type TextItem = z.infer<typeof textItemSchema>;
/** Vertical connector. */
export type ConnectorSpec = z.infer<typeof connectorSchema>;
/** Gameplay markers. */
export type GameplayMarkers = z.infer<typeof markersSchema>;
/** Scale estimate. */
export type ScaleEstimate = z.infer<typeof scaleEstimateSchema>;

/** Short description shown in building lists. */
export interface BuildingSummary {
  readonly id: string;
  readonly name: string;
  readonly floorCount: number;
  readonly updatedAt: string;
}

/** Builds a {@link BuildingSummary}. */
export function summarizeBuilding(spec: BuildingSpec): BuildingSummary {
  return {
    id: spec.id,
    name: spec.name,
    floorCount: spec.floors.length,
    updatedAt: spec.updatedAt,
  };
}
