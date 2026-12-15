import type { ImporterConfig, PoiKind, Rect, Result, RoomType, Vec2 } from "../core";

/** Pixel coordinates in the (cropped) source image, y down. */
export type Vec2Px = Vec2;

/** Decoded RGBA pixels, row-major. */
export interface RasterRGBA {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

/** Binary or labeled image of the same size as the raster. */
export interface Mask {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
}

/** Per-pixel color class (doc 05 S1). */
export const ColorClass = {
  OTHER: 0,
  WHITE: 1,
  INK: 2,
  CRIMSON: 3,
  RASPBERRY: 4,
  PURPLE: 5,
  GREEN: 6,
  GRAY: 7,
} as const;

/** A color class value. */
export type ColorClassId = (typeof ColorClass)[keyof typeof ColorClass];

/** Stage identifiers in run order. */
export const STAGE_IDS = [
  "s00-normalize",
  "s01-classify",
  "s02-badges",
  "s03-overlays",
  "s04-text",
  "s05-ink",
  "s06-doors",
  "s07-scale",
  "s08-occupancy",
  "s09-rooms",
  "s10-ocr",
  "s11-assemble",
] as const;

/** A stage identifier. */
export type StageId = (typeof STAGE_IDS)[number];

/** Diagnostic warning codes (doc 05, Diagnostics). */
export type WarningCode = "W001" | "W002" | "W003" | "W004" | "W005" | "W006" | "W007" | "W008";

/** One warning with an optional image location. */
export interface ImportWarning {
  readonly code: WarningCode;
  readonly message: string;
  readonly at?: Vec2Px;
}

/** Expected importer failure. */
export interface ImportError {
  readonly code: "IMP_E_TOO_LARGE" | "IMP_E_DECODE" | "IMP_E_ABORTED" | "IMP_E_EMPTY";
  readonly message: string;
}

/** A named image layer kept for the diagnostics overlay. */
export interface DebugLayer {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
}

/** Shared per-run context: progress, warnings and debug layers (doc 05 §0). */
export interface StageContext {
  progress(fraction: number, message?: string): void;
  warn(code: WarningCode, message: string, at?: Vec2Px): void;
  debugLayer(name: string, layer: DebugLayer): void;
  readonly signal: AbortSignal;
}

/** A pure pipeline stage. */
export interface Stage<I, O> {
  readonly id: StageId;
  run(input: I, config: ImporterConfig, ctx: StageContext): Result<O, ImportError>;
}

/** Badge found by S2. */
export interface Badge {
  readonly center: Vec2Px;
  readonly radius: number;
  readonly disk: "purple" | "green";
  readonly kind: PoiKind;
  readonly score: number;
}

/** Bookable overlay found by S3. */
export interface OverlayRegion {
  readonly polygon: Vec2Px[];
  readonly color: "green" | "raspberry";
  readonly statusAtCapture: "available" | "booked";
  readonly areaPx: number;
}

/** Restricted outline found by S3 (polygon at the stroke centerline). */
export interface RestrictedRegion {
  readonly polygon: Vec2Px[];
  readonly strokePx: number;
}

/** Text line found by S4. */
export interface TextRegion {
  readonly id: string;
  readonly bbox: Rect;
  readonly style: "base" | "overlay";
  readonly pictogram: boolean;
}

/** Wall centerline segment (S5/S6). */
export interface WallSegment {
  readonly id: string;
  readonly a: Vec2Px;
  readonly b: Vec2Px;
  readonly thickness: number;
  readonly kind: "exterior" | "interior";
  readonly confidence: number;
}

/** Possible door leaf (S5). */
export interface LeafCandidate {
  /** Hinge end (at the wall). */
  readonly a: Vec2Px;
  /** Free end (tip). */
  readonly b: Vec2Px;
  readonly thickness: number;
  /** The hinge is hidden by a badge mask (lower confidence). */
  readonly masked: boolean;
  /** The hinge sits on a restricted outline, which hides the door gap under its stroke. */
  readonly onRestricted: boolean;
}

/** Obstacle outline (S5). */
export interface ObstacleDraft {
  readonly kind: "column" | "shaft" | "stair-treads" | "fixture";
  readonly polygon: Vec2Px[];
}

/** Ink that is deliberately not a wall (S5). */
export interface NonWall {
  readonly kind: "dashed-divider" | "detail";
  readonly a: Vec2Px;
  readonly b: Vec2Px;
}

/** Door or opening (S6). */
export interface DoorDraft {
  readonly id: string;
  readonly kind: "single" | "double" | "opening";
  readonly center: Vec2Px;
  readonly gap: readonly [Vec2Px, Vec2Px];
  readonly widthPx: number;
  readonly wallAngleRad: number;
  readonly swingSide: 1 | -1 | 0;
  readonly hinge?: Vec2Px;
  readonly leafLengthPx?: number;
  readonly hostWallIds: readonly string[];
  readonly leadsOutside: boolean;
  readonly confidence: number;
}

/** Room found by S9. */
export interface RoomDraft {
  readonly polygon: Vec2Px[];
  readonly areaPx: number;
  /** Pole of inaccessibility (pixel grid). */
  readonly pole: Vec2Px;
  readonly restricted: boolean;
  readonly bookable: boolean;
  /** Overlay covering ≥ `bookableRoomCoverage` of the room. */
  readonly overlayIndex: number | undefined;
  readonly badgeIndices: readonly number[];
  readonly doorCount: number;
  readonly areaM2: number;
  /** perimeter² / (4π · area). */
  readonly elongation: number;
  /** Share of the room covered by stair treads. */
  readonly stairShare: number;
  /** Suggestion without text; S11 refines it with OCR text. */
  readonly suggestedType: RoomType;
  readonly confidence: number;
}

/** A grayscale OCR crop (S4). */
export interface OcrCrop {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly gray: Uint8Array;
}
