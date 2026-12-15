/// <reference lib="webworker" />
import type { ImporterRequest, ImporterResponse } from "./protocol";
import { ImportSession } from "./session";
import type { RasterRGBA, StageId } from "./types";

/**
 * Importer worker entry (doc 02 §5): decodes and hashes the file, then delegates to the pure
 * {@link ImportSession}. Cancellation terminates the worker (the stages are synchronous).
 */
const scope = self as unknown as DedicatedWorkerGlobalScope;
const session = new ImportSession({ now: () => performance.now() });

function post(message: ImporterResponse, transfer: Transferable[] = []): void {
  scope.postMessage(message, transfer);
}

async function decode(file: ArrayBuffer, mimeType: string): Promise<RasterRGBA> {
  const bitmap = await createImageBitmap(new Blob([file], { type: mimeType }));
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return { width: image.width, height: image.height, data: image.data };
}

async function sha256Hex(file: ArrayBuffer): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", file));
  return Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function handle(req: ImporterRequest): Promise<void> {
  const onProgress = (fraction: number, stage: StageId): void => {
    post({ type: "progress", id: req.id, fraction, stage });
  };
  if (req.type === "assemble") {
    const r = session.assemble(req.ocr, req.floorId);
    if (r.ok)
      post({ type: "assembled", id: req.id, floor: r.value }, [r.value.overlay.data.buffer]);
    else post({ type: "error", id: req.id, error: r.error });
    return;
  }
  if (req.type === "rerun") {
    const r = session.rerun(req.stage, req.overrides, { onProgress });
    post(
      r.ok
        ? { type: "analyzed", id: req.id, summary: r.value }
        : { type: "error", id: req.id, error: r.error },
    );
    return;
  }
  let raster: RasterRGBA;
  try {
    raster = await decode(req.file, req.mimeType);
  } catch {
    post({
      type: "error",
      id: req.id,
      error: { code: "IMP_E_DECODE", message: "The image could not be decoded." },
    });
    return;
  }
  const hash = await sha256Hex(req.file);
  const r = session.analyze(raster, hash, req.profile, {
    onProgress,
    ...(req.crop ? { crop: req.crop } : {}),
    ...(req.overrides ? { overrides: req.overrides } : {}),
  });
  post(
    r.ok
      ? { type: "analyzed", id: req.id, summary: r.value }
      : { type: "error", id: req.id, error: r.error },
  );
}

scope.onmessage = (event: MessageEvent<ImporterRequest>) => {
  void handle(event.data);
};
