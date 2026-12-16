import type { ImportProfile, Rect, TextRecognizerPort } from "../../core";
import {
  recognizeCrops,
  type AssembledFloor,
  type ImportError,
  type ImporterRequest,
  type ImporterResponse,
  type StageId,
} from "../../importer";

/** The part of a `Worker` the service uses, so tests can run the importer in-process. */
export interface WorkerLike {
  postMessage(message: ImporterRequest, transfer?: Transferable[]): void;
  onmessage: ((event: MessageEvent<ImporterResponse>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  terminate(): void;
}

/** Progress of one floor: pipeline stage, or OCR. */
export type ImportProgress = (fraction: number, stage: StageId | "ocr") => void;

/** Expected failure of a floor import. */
export class ImportFailure extends Error {
  constructor(readonly error: ImportError) {
    super(error.message);
    this.name = "ImportFailure";
  }
}

const ABORTED: ImportError = { code: "IMP_E_ABORTED", message: "The import was cancelled." };

interface Pending {
  resolve(message: ImporterResponse): void;
  onProgress: ImportProgress | undefined;
}

/**
 * Owns the importer worker and runs one floor at a time: analyze (S0–S9) in the worker, OCR of
 * the text crops on the main thread through the recognizer port, then S10–S11 in the worker
 * (`ImportService`, doc 06 §4). Without OCR, rooms come out unlabeled and the user types labels.
 */
export class ImportService {
  private worker: WorkerLike | undefined;
  private nextId = 1;
  private readonly pending = new Map<number, Pending>();
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly createWorker: () => WorkerLike,
    private readonly recognizer: () => Promise<TextRecognizerPort | undefined>,
  ) {}

  /** Imports one screenshot. Calls are queued: the worker keeps one analysis at a time. */
  importFloor(
    file: Blob,
    floorId: string,
    profile: ImportProfile,
    options: { crop?: Rect; onProgress?: ImportProgress } = {},
  ): Promise<AssembledFloor> {
    const run = this.queue.then(() => this.run(file, floorId, profile, options));
    this.queue = run.catch(() => undefined);
    return run;
  }

  /** Stops the worker (it is restarted on the next import). */
  dispose(): void {
    this.fail("The import was cancelled.");
  }

  private fail(message: string): void {
    this.worker?.terminate();
    this.worker = undefined;
    for (const p of this.pending.values()) {
      p.resolve({ type: "error", id: 0, error: { code: "IMP_E_ABORTED", message } });
    }
    this.pending.clear();
  }

  private async run(
    file: Blob,
    floorId: string,
    profile: ImportProfile,
    options: { crop?: Rect; onProgress?: ImportProgress },
  ): Promise<AssembledFloor> {
    const bytes = await file.arrayBuffer();
    const analyzed = await this.request(
      (id) => ({
        type: "analyze",
        id,
        file: bytes,
        mimeType: file.type || "image/png",
        profile,
        ...(options.crop ? { crop: options.crop } : {}),
      }),
      options.onProgress,
      [bytes],
    );
    if (analyzed.type !== "analyzed") throw failure(analyzed);
    const worker = this.worker;
    options.onProgress?.(0, "ocr");
    const port = await this.recognizer().catch(() => undefined);
    const ocr = await recognizeCrops(analyzed.summary.crops, port, profile).catch(() => []);
    options.onProgress?.(1, "ocr");
    // A new worker has no analysis: the import was cancelled while OCR ran.
    if (this.worker !== worker) throw new ImportFailure(ABORTED);
    const assembled = await this.request((id) => ({ type: "assemble", id, ocr, floorId }));
    if (assembled.type !== "assembled") throw failure(assembled);
    return assembled.floor;
  }

  private request(
    build: (id: number) => ImporterRequest,
    onProgress?: ImportProgress,
    transfer: Transferable[] = [],
  ): Promise<ImporterResponse> {
    const worker = this.ensureWorker();
    const id = this.nextId++;
    return new Promise((resolve) => {
      this.pending.set(id, { resolve, onProgress });
      worker.postMessage(build(id), transfer);
    });
  }

  private ensureWorker(): WorkerLike {
    if (this.worker) return this.worker;
    const worker = this.createWorker();
    worker.onmessage = (event) => {
      this.receive(event.data);
    };
    worker.onerror = (event) => {
      event.preventDefault();
      this.fail(`The importer stopped: ${event.message || "unknown error"}.`);
    };
    this.worker = worker;
    return worker;
  }

  private receive(message: ImporterResponse): void {
    const p = this.pending.get(message.id);
    if (!p) return;
    if (message.type === "progress") {
      p.onProgress?.(message.fraction, message.stage);
      return;
    }
    this.pending.delete(message.id);
    p.resolve(message);
  }
}

function failure(message: ImporterResponse): ImportFailure {
  return new ImportFailure(
    message.type === "error"
      ? message.error
      : { code: "IMP_E_EMPTY", message: "The importer sent an unexpected reply." },
  );
}
