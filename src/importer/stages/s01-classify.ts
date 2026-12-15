import type { ImporterConfig, ImportProfile } from "../../core";
import { chroma, deltaE2000, rgbToLab, type Lab } from "../lib/color";
import { ColorClass, type ColorClassId, type Mask, type RasterRGBA } from "../types";

/** Per-pixel color classes (doc 05 S1). */
export interface ClassMap extends Mask {
  /** CIELAB lightness per pixel, rounded (0..100), for later stages (glyphs, OCR crops). */
  readonly lightness: Uint8Array;
  /** CIELAB chroma per pixel, rounded and capped at 255 (tells tinted strokes from black ink). */
  readonly chroma: Uint8Array;
}

/** Reference colors per semantic class, from the profile layers. */
export interface ClassSamples {
  readonly crimson: readonly Lab[];
  readonly raspberry: readonly Lab[];
  readonly purple: readonly Lab[];
  readonly green: readonly Lab[];
  readonly gray: readonly Lab[];
  readonly maxDeltaE: {
    crimson: number;
    raspberry: number;
    purple: number;
    green: number;
    gray: number;
  };
}

/** Lab samples and tolerances from an import profile (each layer's own `maxDeltaE`). */
export function classSamples(profile: ImportProfile): ClassSamples {
  const labs = (rgb: readonly (readonly [number, number, number])[]): Lab[] =>
    rgb.map(([r, g, b]) => rgbToLab(r, g, b));
  const l = profile.layers;
  return {
    crimson: labs(l.restricted.samples),
    raspberry: labs(l.overlayRaspberry.samples),
    purple: labs(l.badgePurple.samples),
    green: labs([...l.overlayGreen.samples, ...l.badgeGreen.samples]),
    gray: labs(l.baseGray.samples),
    maxDeltaE: {
      crimson: l.restricted.maxDeltaE,
      raspberry: l.overlayRaspberry.maxDeltaE,
      purple: l.badgePurple.maxDeltaE,
      green: Math.max(l.overlayGreen.maxDeltaE, l.badgeGreen.maxDeltaE),
      gray: l.baseGray.maxDeltaE,
    },
  };
}

function minDelta(lab: Lab, samples: readonly Lab[]): number {
  let best = Infinity;
  for (const s of samples) best = Math.min(best, deltaE2000(lab, s));
  return best;
}

/** Classifies one Lab color by the priority order of doc 05 S1. */
export function classifyLab(lab: Lab, s: ClassSamples, config: ImporterConfig): ColorClassId {
  if (lab[0] >= config.whiteMinL && chroma(lab) <= config.whiteMaxChroma) return ColorClass.WHITE;
  if (lab[0] <= config.inkMaxL) return darkClass(lab, s);
  return coloredClass(lab, s);
}

/** Chroma from which a dark pixel may be a crimson border pixel rather than ink. */
const DARK_CRIMSON_MIN_CHROMA = 40;

/**
 * Dark pixels are ink, except saturated crimson: a restricted border darkened by compression
 * (WebP) falls below `inkMaxL` but must stay crimson.
 */
function darkClass(lab: Lab, s: ClassSamples): ColorClassId {
  if (chroma(lab) < DARK_CRIMSON_MIN_CHROMA) return ColorClass.INK;
  const dCrimson = minDelta(lab, s.crimson);
  const crimson = dCrimson <= s.maxDeltaE.crimson && dCrimson < minDelta(lab, s.raspberry);
  return crimson ? ColorClass.CRIMSON : ColorClass.INK;
}

function coloredClass(lab: Lab, s: ClassSamples): ColorClassId {
  const dCrimson = minDelta(lab, s.crimson);
  const dRaspberry = minDelta(lab, s.raspberry);
  const crimsonOk = dCrimson <= s.maxDeltaE.crimson;
  const raspberryOk = dRaspberry <= s.maxDeltaE.raspberry;
  if (crimsonOk && (!raspberryOk || dCrimson <= dRaspberry)) return ColorClass.CRIMSON;
  if (raspberryOk) return ColorClass.RASPBERRY;
  if (minDelta(lab, s.purple) <= s.maxDeltaE.purple) return ColorClass.PURPLE;
  if (minDelta(lab, s.green) <= s.maxDeltaE.green) return ColorClass.GREEN;
  if (minDelta(lab, s.gray) <= s.maxDeltaE.gray) return ColorClass.GRAY;
  return ColorClass.OTHER;
}

const LUT_BITS = 5;
const LUT_SIZE = 1 << LUT_BITS;

/** 32 × 32 × 32 lookup tables over quantized sRGB: class and lightness per bin. */
export function buildClassLut(
  samples: ClassSamples,
  config: ImporterConfig,
): { classes: Uint8Array; lightness: Uint8Array; chroma: Uint8Array } {
  const n = LUT_SIZE ** 3;
  const classes = new Uint8Array(n);
  const lightness = new Uint8Array(n);
  const chromaLut = new Uint8Array(n);
  const step = 256 / LUT_SIZE;
  for (let r = 0; r < LUT_SIZE; r += 1) {
    for (let g = 0; g < LUT_SIZE; g += 1) {
      for (let b = 0; b < LUT_SIZE; b += 1) {
        const lab = rgbToLab((r + 0.5) * step, (g + 0.5) * step, (b + 0.5) * step);
        const i = (r * LUT_SIZE + g) * LUT_SIZE + b;
        classes[i] = classifyLab(lab, samples, config);
        lightness[i] = Math.round(Math.max(0, Math.min(100, lab[0])));
        chromaLut[i] = Math.min(255, Math.round(chroma(lab)));
      }
    }
  }
  return { classes, lightness, chroma: chromaLut };
}

/** S1 — classifies every pixel. Transparent pixels count as white. */
export function classifyColors(
  raster: RasterRGBA,
  profile: ImportProfile,
  config: ImporterConfig,
): ClassMap {
  const lut = buildClassLut(classSamples(profile), config);
  const n = raster.width * raster.height;
  const data = new Uint8Array(n);
  const lightness = new Uint8Array(n);
  const chromaOut = new Uint8Array(n);
  const shift = 8 - LUT_BITS;
  for (let i = 0; i < n; i += 1) {
    const a = raster.data[i * 4 + 3] ?? 255;
    if (a < 128) {
      data[i] = ColorClass.WHITE;
      lightness[i] = 100;
      continue;
    }
    const r = (raster.data[i * 4] ?? 0) >> shift;
    const g = (raster.data[i * 4 + 1] ?? 0) >> shift;
    const b = (raster.data[i * 4 + 2] ?? 0) >> shift;
    const k = (r * LUT_SIZE + g) * LUT_SIZE + b;
    data[i] = lut.classes[k] ?? 0;
    lightness[i] = lut.lightness[k] ?? 0;
    chromaOut[i] = lut.chroma[k] ?? 0;
  }
  return { width: raster.width, height: raster.height, data, lightness, chroma: chromaOut };
}
