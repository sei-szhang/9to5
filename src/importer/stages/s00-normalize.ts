import { err, ok, type ImporterConfig, type Rect, type Result } from "../../core";
import type { ImportError, RasterRGBA } from "../types";

/** Input of S0: the decoded image, its file hash, and an optional crop. */
export interface NormalizeInput {
  readonly raster: RasterRGBA;
  /** SHA-256 of the original file bytes, hex (computed by the runner with Web Crypto). */
  readonly imageHash: string;
  readonly crop?: Rect | undefined;
}

/** Output of S0. */
export interface NormalizeOutput {
  readonly raster: RasterRGBA;
  readonly imageHash: string;
  readonly crop: Rect | undefined;
  /** 2 when the image was upscaled, else 1. Coordinates are in the upscaled image. */
  readonly upscale: number;
}

/** S0 — size checks, crop and optional 2× upscale (doc 05 S0). */
export function normalize(
  input: NormalizeInput,
  config: ImporterConfig,
): Result<NormalizeOutput, ImportError> {
  const { raster } = input;
  if (raster.width === 0 || raster.height === 0) {
    return err({ code: "IMP_E_EMPTY", message: "The image is empty." });
  }
  const tooLarge =
    raster.width > config.maxSidePx ||
    raster.height > config.maxSidePx ||
    raster.width * raster.height > config.maxMegapixels * 1e6;
  if (tooLarge) {
    return err({
      code: "IMP_E_TOO_LARGE",
      message: `The image is ${String(raster.width)} × ${String(raster.height)} px; the limit is ${String(config.maxSidePx)} px per side and ${String(config.maxMegapixels)} MP.`,
    });
  }
  const cropped = input.crop ? cropRaster(raster, input.crop) : raster;
  const upscale =
    config.upscaleBelowWidthPx > 0 && cropped.width < config.upscaleBelowWidthPx ? 2 : 1;
  return ok({
    raster: upscale === 2 ? upscale2x(cropped) : cropped,
    imageHash: input.imageHash,
    crop: input.crop,
    upscale,
  });
}

/** Copies a rectangle (clamped to the image). */
export function cropRaster(r: RasterRGBA, rect: Rect): RasterRGBA {
  const x0 = Math.max(0, Math.floor(rect.x));
  const y0 = Math.max(0, Math.floor(rect.y));
  const x1 = Math.min(r.width, Math.floor(rect.x + rect.width));
  const y1 = Math.min(r.height, Math.floor(rect.y + rect.height));
  const width = Math.max(0, x1 - x0);
  const height = Math.max(0, y1 - y0);
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const src = ((y + y0) * r.width + x0) * 4;
    data.set(r.data.subarray(src, src + width * 4), y * width * 4);
  }
  return { width, height, data };
}

/** Bilinear 2× upscale. */
export function upscale2x(r: RasterRGBA): RasterRGBA {
  const width = r.width * 2;
  const height = r.height * 2;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const sy = Math.min(r.height - 1, Math.max(0, (y + 0.5) / 2 - 0.5));
    const y0 = Math.floor(sy);
    const y1 = Math.min(r.height - 1, y0 + 1);
    const fy = sy - y0;
    for (let x = 0; x < width; x += 1) {
      const sx = Math.min(r.width - 1, Math.max(0, (x + 0.5) / 2 - 0.5));
      const x0 = Math.floor(sx);
      const x1 = Math.min(r.width - 1, x0 + 1);
      const fx = sx - x0;
      for (let c = 0; c < 4; c += 1) {
        const v00 = r.data[(y0 * r.width + x0) * 4 + c] ?? 0;
        const v01 = r.data[(y0 * r.width + x1) * 4 + c] ?? 0;
        const v10 = r.data[(y1 * r.width + x0) * 4 + c] ?? 0;
        const v11 = r.data[(y1 * r.width + x1) * 4 + c] ?? 0;
        const top = v00 + (v01 - v00) * fx;
        const bottom = v10 + (v11 - v10) * fx;
        data[(y * width + x) * 4 + c] = top + (bottom - top) * fy;
      }
    }
  }
  return { width, height, data };
}
