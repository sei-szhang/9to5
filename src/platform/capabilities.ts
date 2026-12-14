import type { CapabilityReport, CapabilityStatus } from "../core";
import { classifyRenderer, protocolOf } from "./capability-rules";

/** Time allowed for each asynchronous probe. */
const PROBE_TIMEOUT_MS = 3_000;

/** Probes every capability. Never throws; failures become `missing` entries. */
export async function probeCapabilities(): Promise<CapabilityReport> {
  const [indexedDb, persistent, workers] = await Promise.all([
    settle(probeIndexedDb, "indexedDb", "IndexedDB"),
    settle(probePersistence, "persistentStorage", "Persistent storage"),
    settle(probeWorkers, "workers", "Web Workers"),
  ]);
  const wasm = probeWasm();
  return {
    protocol: protocolOf(location.protocol),
    userAgent: navigator.userAgent,
    items: [probeWebGl2(), indexedDb, persistent, workers, wasm, ocrStatus(workers, wasm)],
  };
}

function probeWebGl2(): CapabilityStatus {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2");
  if (!gl) {
    return {
      id: "webgl2",
      label: "WebGL 2",
      state: "missing",
      detail: "WebGL 2 is not available.",
      fallback: "Play and the 3D preview are disabled. The importer still works.",
    };
  }
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = info
    ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
    : String(gl.getParameter(gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return classifyRenderer(renderer);
}

async function probeIndexedDb(): Promise<CapabilityStatus> {
  const name = "nine-to-five-probe";
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("probe");
    request.onsuccess = () => {
      request.result.close();
      resolve();
    };
    request.onerror = () => {
      reject(request.error ?? new Error("open failed"));
    };
  });
  indexedDB.deleteDatabase(name);
  return { id: "indexedDb", label: "IndexedDB", state: "ok", detail: "Read/write OK" };
}

async function probePersistence(): Promise<CapabilityStatus> {
  const persisted = await navigator.storage.persisted();
  if (persisted) {
    return { id: "persistentStorage", label: "Persistent storage", state: "ok", detail: "Granted" };
  }
  return {
    id: "persistentStorage",
    label: "Persistent storage",
    state: "degraded",
    detail: "Best-effort: the browser may evict data under storage pressure.",
    fallback: "Export buildings to .9to5.json as a backup.",
  };
}

async function probeWorkers(): Promise<CapabilityStatus> {
  const source = "self.onmessage = (e) => self.postMessage(e.data * 2);";
  const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
  const worker = new Worker(url);
  try {
    const answer = await new Promise<unknown>((resolve, reject) => {
      worker.onmessage = (event) => {
        resolve(event.data);
      };
      worker.onerror = (event) => {
        reject(new Error(event.message || "worker error"));
      };
      worker.postMessage(21);
    });
    if (answer !== 42) throw new Error("Unexpected worker reply");
    return { id: "workers", label: "Web Workers", state: "ok", detail: "Blob-URL workers run" };
  } finally {
    worker.terminate();
    URL.revokeObjectURL(url);
  }
}

function probeWasm(): CapabilityStatus {
  // Smallest valid module: magic number + version 1.
  const module = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]);
  const valid = typeof WebAssembly === "object" && WebAssembly.validate(module);
  return valid
    ? { id: "wasm", label: "WebAssembly", state: "ok", detail: "Available" }
    : { id: "wasm", label: "WebAssembly", state: "missing", detail: "Not available" };
}

/** OCR needs workers and WebAssembly; the full check is spike SP-1 in Diagnostics. */
function ocrStatus(workers: CapabilityStatus, wasm: CapabilityStatus): CapabilityStatus {
  if (workers.state === "ok" && wasm.state === "ok") {
    return {
      id: "ocr",
      label: "OCR (Tesseract)",
      state: "ok",
      detail: "Bundled English model. Run the SP-1 self-test in Diagnostics to confirm.",
    };
  }
  return {
    id: "ocr",
    label: "OCR (Tesseract)",
    state: "missing",
    detail: "Requires Web Workers and WebAssembly.",
    fallback: "Room labels are entered by hand in the wizard.",
  };
}

async function settle(
  probe: () => Promise<CapabilityStatus>,
  id: CapabilityStatus["id"],
  label: string,
): Promise<CapabilityStatus> {
  try {
    return await withTimeout(probe(), PROBE_TIMEOUT_MS);
  } catch (error) {
    return {
      id,
      label,
      state: "missing",
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`No answer within ${ms} ms`));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}
