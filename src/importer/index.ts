/** Importer pipeline (doc 05): pure stages S0–S11, runner and worker protocol. */
export * from "./types";
export { DEFAULT_PROFILE } from "./default-profile";
export {
  normalize,
  cropRaster,
  upscale2x,
  type NormalizeInput,
  type NormalizeOutput,
} from "./stages/s00-normalize";
export {
  classifyColors,
  classifyLab,
  classSamples,
  buildClassLut,
  type ClassMap,
  type ClassSamples,
} from "./stages/s01-classify";
export {
  detectBadges,
  classifyGlyph,
  sampleGlyph,
  glyphSampler,
  encodeGlyph,
  decodeGlyph,
  GLYPH_SIZE,
  type BadgeOutput,
  type GlyphSampler,
} from "./stages/s02-badges";
export {
  detectOverlays,
  componentPolygon,
  strokeWidth,
  type OverlayOutput,
} from "./stages/s03-overlays";
export {
  detectText,
  ocrCrop,
  otsuThreshold,
  bicubicScale,
  type TextOutput,
} from "./stages/s04-text";
export { extractInk, inkMask, removeDashes, type InkOutput } from "./stages/s05-ink";
export { detectDoors, type DoorFound, type DoorOutput } from "./stages/s06-doors";
export { estimateScale } from "./stages/s07-scale";
export { occupancy, floodOutside, type OccupancyOutput } from "./stages/s08-occupancy";
export {
  detectRooms,
  suggestRoomType,
  type RoomsInput,
  type RoomsOutput,
  type TypeFeatures,
} from "./stages/s09-rooms";
export {
  recognizeCrops,
  normalizeTexts,
  normalizeText,
  patternOf,
  type RecognizedText,
  type TextPattern,
} from "./stages/s10-ocr";
export {
  assemble,
  stableIds,
  type ConnectorCandidate,
  type DiagnosticsReport,
  type FloorDraft,
} from "./stages/s11-assemble";
export {
  analyze,
  analysisWarnings,
  type Analysis,
  type AnalyzeInput,
  type RunOptions,
} from "./runner";
export { renderDiagnostics } from "./diagnostics";
export { ImportSession, type AnalysisSummary, type AssembledFloor } from "./session";
export type { ImporterRequest, ImporterResponse } from "./protocol";
// Raster helpers the editor reuses for room merging (D-060).
export { createMask, drawLine, fillPolygon } from "./lib/mask";
export { traceOuterContour, simplifyRing } from "./lib/contour";
