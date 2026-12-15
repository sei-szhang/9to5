import type { ImporterConfig, ScaleEstimate } from "../../core";
import type { StageContext } from "../types";
import type { DoorFound } from "./s06-doors";

const SAMPLE_MIN_CONFIDENCE = 0.7;
const LOW_SAMPLE_CONFIDENCE_CAP = 0.3;
const FULL_CONFIDENCE_SAMPLES = 5;
const IQR_SCALE = 0.4;

function quantile(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const a = sorted[lo] ?? 0;
  const b = sorted[hi] ?? a;
  return a + (b - a) * (pos - lo);
}

/** S7 — meters per pixel from door leaves and gaps (doc 05 S7). */
export function estimateScale(
  doors: readonly DoorFound[],
  doorWidthM: number,
  config: ImporterConfig,
  ctx: StageContext,
): ScaleEstimate & { readonly doorPx: number } {
  const samples = doors
    .filter((d) => d.kind === "single" && d.confidence >= SAMPLE_MIN_CONFIDENCE)
    .map((d) => ((d.leafLengthPx ?? d.widthPx) + d.widthPx) / 2)
    .sort((a, b) => a - b);
  const n = samples.length;
  if (n === 0) {
    ctx.warn("W001", "No door was found to estimate the scale; set it in the Scale step.");
    return {
      method: "door-leaf",
      metersPerPixel: doorWidthM / 30,
      confidence: 0,
      samples: 0,
      doorPx: 30,
    };
  }
  const m = quantile(samples, 0.5);
  const iqr = quantile(samples, 0.75) - quantile(samples, 0.25);
  let confidence =
    Math.max(0, Math.min(1, 1 - iqr / m / IQR_SCALE)) * Math.min(1, n / FULL_CONFIDENCE_SAMPLES);
  if (n < config.scaleMinSamples) {
    confidence = Math.min(confidence, LOW_SAMPLE_CONFIDENCE_CAP);
    ctx.warn("W001", `Only ${String(n)} doors were usable for the scale; please confirm it.`);
  }
  return { method: "door-leaf", metersPerPixel: doorWidthM / m, confidence, samples: n, doorPx: m };
}
