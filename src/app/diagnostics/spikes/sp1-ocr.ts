import { SPIKE_CONFIG, type TextCrop, type TextRecognizerPort } from "../../../core";
import floorImageUrl from "../../../../fixtures/png/floor1.png?inline";
import truth from "../../../../fixtures/truth/floor1.truth.json";
import type { SpikeResult } from "../spike-types";

/** Characters room labels may contain (doc 04). */
const LABEL_WHITELIST = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-";
/** Gray levels in an 8-bit histogram. */
const LEVELS = 256;

interface TruthRoom {
  readonly label: string;
  readonly labelAt: readonly number[];
}

/** SP-1: OCR every room label of fixture floor 1 with the bundled offline engine. */
export async function runSp1(
  ocr: TextRecognizerPort & { init(): Promise<void> },
): Promise<SpikeResult> {
  const started = performance.now();
  await ocr.init();
  const initMs = performance.now() - started;
  const image = await loadImage(floorImageUrl);
  const rooms = (truth.rooms as readonly TruthRoom[]).filter((r) => r.label !== "");
  const crops = rooms.map((room, i) => cropLabel(image, room, i));
  const results = await ocr.recognize(crops, { whitelist: LABEL_WHITELIST, singleLine: true });
  const misses = rooms.filter((room, i) => results[i]?.text.replace(/\s+/g, "") !== room.label);
  const recall = (rooms.length - misses.length) / rooms.length;
  const pass = recall >= SPIKE_CONFIG.sp1MinLabelRecall;
  return {
    id: "sp1",
    pass,
    summary: `${rooms.length - misses.length}/${rooms.length} labels read exactly (${Math.round(recall * 100)} %).`,
    details: {
      engineInitMs: Math.round(initMs),
      recognizeMs: Math.round(performance.now() - started - initMs),
      protocol: location.protocol,
      read: results.map((r) => r.text || "∅").join(" "),
      expected: rooms.map((r) => r.label).join(" "),
      misses: misses.map((r) => r.label).join(" ") || "none",
    },
    durationMs: performance.now() - started,
  };
}

async function loadImage(url: string): Promise<ImageData> {
  const bitmap = await createImageBitmap(await (await fetch(url)).blob());
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas is not available");
  ctx.drawImage(bitmap, 0, 0);
  return ctx.getImageData(0, 0, bitmap.width, bitmap.height);
}

/** Cuts a box above the label baseline, converts to gray, upscales and binarizes it. */
function cropLabel(image: ImageData, room: TruthRoom, index: number): TextCrop {
  const halfW = SPIKE_CONFIG.sp1CropHalfWidthPx;
  const scale = SPIKE_CONFIG.sp1UpscaleFactor;
  const x0 = Math.max(0, Math.round((room.labelAt[0] ?? 0) - halfW));
  const y0 = Math.max(0, Math.round((room.labelAt[1] ?? 0) - SPIKE_CONFIG.sp1CropAbovePx));
  const w = Math.min(image.width - x0, halfW * 2);
  const h = Math.min(image.height - y0, SPIKE_CONFIG.sp1CropAbovePx + SPIKE_CONFIG.sp1CropBelowPx);
  const small = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const o = ((y0 + y) * image.width + x0 + x) * 4;
      const r = image.data[o] ?? 0;
      const g = image.data[o + 1] ?? 0;
      const b = image.data[o + 2] ?? 0;
      small[y * w + x] = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    }
  }
  // Otsu threshold; the majority side is background, so text polarity follows automatically.
  const threshold = otsuThreshold(small);
  const darkCount = small.reduce((n, v) => n + (v <= threshold ? 1 : 0), 0);
  const textIsDark = darkCount < small.length / 2;
  const gray = new Uint8Array(w * scale * h * scale);
  for (let y = 0; y < h * scale; y += 1) {
    for (let x = 0; x < w * scale; x += 1) {
      const v = bilinear(small, w, h, (x + 0.5) / scale - 0.5, (y + 0.5) / scale - 0.5);
      const isText = textIsDark ? v <= threshold : v > threshold;
      gray[y * w * scale + x] = isText ? 0 : LEVELS - 1;
    }
  }
  return { id: `room-${index}`, width: w * scale, height: h * scale, gray };
}

/** Samples a gray image at fractional coordinates, clamped to the edges. */
function bilinear(img: Uint8Array, w: number, h: number, fx: number, fy: number): number {
  const x = Math.min(w - 1, Math.max(0, fx));
  const y = Math.min(h - 1, Math.max(0, fy));
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(w - 1, x0 + 1);
  const y1 = Math.min(h - 1, y0 + 1);
  const at = (px: number, py: number): number => img[py * w + px] ?? 0;
  const top = at(x0, y0) + (at(x1, y0) - at(x0, y0)) * (x - x0);
  const bottom = at(x0, y1) + (at(x1, y1) - at(x0, y1)) * (x - x0);
  return top + (bottom - top) * (y - y0);
}

/** Otsu's method: the threshold that maximizes between-class variance. */
function otsuThreshold(values: Uint8Array): number {
  const histogram = new Array<number>(LEVELS).fill(0);
  for (const v of values) histogram[v] = (histogram[v] ?? 0) + 1;
  const total = values.length;
  const sumAll = histogram.reduce((sum, count, level) => sum + count * level, 0);
  let weightBack = 0;
  let sumBack = 0;
  let best = 0;
  let bestVariance = -1;
  for (let t = 0; t < LEVELS; t += 1) {
    weightBack += histogram[t] ?? 0;
    const weightFore = total - weightBack;
    if (weightBack === 0 || weightFore === 0) continue;
    sumBack += t * (histogram[t] ?? 0);
    const meanBack = sumBack / weightBack;
    const meanFore = (sumAll - sumBack) / weightFore;
    const variance = weightBack * weightFore * (meanBack - meanFore) ** 2;
    if (variance > bestVariance) {
      bestVariance = variance;
      best = t;
    }
  }
  return best;
}
