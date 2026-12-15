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
