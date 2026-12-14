import { createWorker, OEM, PSM, type Worker as TesseractWorker } from "tesseract.js";
import workerSource from "tesseract.js/dist/worker.min.js?raw";
import coreSource from "tesseract.js-core/tesseract-core-simd-lstm.wasm.js?raw";
import langDataUrl from "../../vendor/tessdata/eng.traineddata.gz?inline";
import type { Logger, OcrOptions, OcrResult, TextCrop, TextRecognizerPort } from "../core";

/**
 * Pseudo-URL prefix for the language data. The worker's `fetch` is wrapped so this prefix is
 * answered from data embedded in the worker source: no request is ever made (ADR-009, SP-1).
 */
const INLINE_LANG_PREFIX = "nine-to-five-inline://tessdata";

/**
 * Tesseract.js needs a core path even when the core is already loaded; it is never fetched
 * because the core source is part of the worker blob (spike SP-1: from `file://`, a blob worker
 * cannot import a second blob URL, since each context has its own opaque origin).
 */
const UNUSED_CORE_PATH = "nine-to-five-inline://core.js";

/** Tesseract reports confidence as 0..100. */
const CONFIDENCE_SCALE = 100;

/** Offline Tesseract.js recognizer with every asset inlined (FR-IMP-04, ADR-009). */
export class TesseractRecognizer implements TextRecognizerPort {
  private worker: Promise<TesseractWorker> | undefined;
  private readonly urls: string[] = [];
  private ready = false;

  constructor(private readonly logger: Logger) {}

  /** True after the engine has initialized successfully. */
  get available(): boolean {
    return this.ready;
  }

  /** Starts the engine; resolves when the model is loaded. */
  async init(): Promise<void> {
    await this.getWorker();
  }

  /** Recognizes each crop as a single block or line of text. */
  async recognize(crops: readonly TextCrop[], options: OcrOptions): Promise<OcrResult[]> {
    const worker = await this.getWorker();
    await worker.setParameters({
      tessedit_char_whitelist: options.whitelist ?? "",
      tessedit_pageseg_mode: options.singleLine === false ? PSM.SINGLE_BLOCK : PSM.SINGLE_LINE,
    });
    const results: OcrResult[] = [];
    for (const crop of crops) {
      const { data } = await worker.recognize(await cropToPng(crop));
      results.push({
        id: crop.id,
        text: data.text.trim(),
        confidence: data.confidence / CONFIDENCE_SCALE,
      });
    }
    return results;
  }

  /** Terminates the worker and frees blob URLs. */
  async dispose(): Promise<void> {
    const pending = this.worker;
    this.worker = undefined;
    this.ready = false;
    if (pending) await (await pending).terminate();
    for (const url of this.urls.splice(0)) URL.revokeObjectURL(url);
  }

  private getWorker(): Promise<TesseractWorker> {
    this.worker ??= this.start().catch((error: unknown) => {
      this.worker = undefined;
      throw error;
    });
    return this.worker;
  }

  private async start(): Promise<TesseractWorker> {
    const workerUrl = this.blobUrl(
      new Blob([fetchPrelude(langDataUrl), coreSource, "\n", workerSource], {
        type: "text/javascript",
      }),
    );
    const worker = await createWorker("eng", OEM.LSTM_ONLY, {
      workerPath: workerUrl,
      workerBlobURL: false,
      corePath: UNUSED_CORE_PATH,
      langPath: INLINE_LANG_PREFIX,
      cacheMethod: "none",
      gzip: true,
    });
    this.ready = true;
    this.logger.info("ocr", "Tesseract initialized (eng fast, LSTM).");
    return worker;
  }

  private blobUrl(blob: Blob): string {
    const url = URL.createObjectURL(blob);
    this.urls.push(url);
    return url;
  }
}

/** Worker prelude: serves the embedded language data for {@link INLINE_LANG_PREFIX} URLs. */
function fetchPrelude(dataUrl: string): string {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  return [
    `const __nineToFiveLang = ${JSON.stringify(base64)};`,
    "const __nineToFiveFetch = self.fetch.bind(self);",
    "self.fetch = (url, init) => {",
    `  if (typeof url === 'string' && url.startsWith(${JSON.stringify(INLINE_LANG_PREFIX)})) {`,
    "    const bytes = Uint8Array.from(atob(__nineToFiveLang), (c) => c.charCodeAt(0));",
    "    return Promise.resolve(new Response(bytes));",
    "  }",
    "  return __nineToFiveFetch(url, init);",
    "};",
    "",
  ].join("\n");
}

/** Encodes a grayscale crop as a PNG blob for Tesseract. */
async function cropToPng(crop: TextCrop): Promise<Blob> {
  const canvas = new OffscreenCanvas(crop.width, crop.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas is not available");
  const image = ctx.createImageData(crop.width, crop.height);
  for (let i = 0; i < crop.gray.length; i += 1) {
    const v = crop.gray[i] ?? 0;
    image.data[i * 4] = v;
    image.data[i * 4 + 1] = v;
    image.data[i * 4 + 2] = v;
    image.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas.convertToBlob({ type: "image/png" });
}
