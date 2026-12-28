import type { StoragePort } from "../../core";
import { mergePerf, parsePerf, type PerfRecord } from "../../game";

/** Where the performance record is kept (SCR-2190). */
export const PERF_KEY = "perf-record";

let queue: Promise<unknown> = Promise.resolve();

/** Adds newly counted frames to the stored record; failing to store them does no harm. */
export function savePerf(storage: StoragePort, add: PerfRecord): Promise<void> {
  const next = queue.then(async () => {
    const stored = parsePerf(await (await storage.getImage(PERF_KEY))?.text());
    const text = JSON.stringify(mergePerf(stored, add));
    await storage.putImage(PERF_KEY, new Blob([text], { type: "application/json" }));
  });
  queue = next.catch(() => undefined);
  return next.catch(() => undefined);
}
