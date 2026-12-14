import { openDatabase, requestToPromise } from "../../../platform";
import type { SpikeResult } from "../spike-types";

const DB_NAME = "nine-to-five-spikes";
const STORE = "markers";
const KEY = "sp2";

interface Marker {
  readonly writtenAt: string;
  readonly token: string;
}

/**
 * SP-2: the first run writes a marker; a run after restarting Chrome finds it.
 * `reset` clears the marker to start over.
 */
export async function runSp2(reset = false): Promise<SpikeResult> {
  const started = performance.now();
  const db = await openDatabase(DB_NAME, 1, (d) => {
    d.createObjectStore(STORE);
  });
  const store = (mode: IDBTransactionMode): IDBObjectStore =>
    db.transaction(STORE, mode).objectStore(STORE);
  if (reset) await requestToPromise(store("readwrite").delete(KEY));
  const existing = (await requestToPromise(store("readonly").get(KEY))) as Marker | undefined;
  const persisted = await navigator.storage.persisted();
  const estimate = await navigator.storage.estimate();
  const common = {
    protocol: location.protocol,
    persistedFlag: persisted,
    usageKB: Math.round((estimate.usage ?? 0) / 1024),
    quotaMB: Math.round((estimate.quota ?? 0) / 1024 / 1024),
  };
  db.close();
  if (existing) {
    return {
      id: "sp2",
      pass: true,
      summary: `Marker from ${existing.writtenAt} found. Data survived since it was written.`,
      details: { ...common, token: existing.token },
      durationMs: performance.now() - started,
    };
  }
  const marker: Marker = { writtenAt: new Date().toISOString(), token: crypto.randomUUID() };
  const writeDb = await openDatabase(DB_NAME, 1, (d) => {
    d.createObjectStore(STORE);
  });
  await requestToPromise(
    writeDb.transaction(STORE, "readwrite").objectStore(STORE).put(marker, KEY),
  );
  writeDb.close();
  return {
    id: "sp2",
    pass: null,
    summary: "Marker written. Quit Chrome completely, reopen 9to5.html and run SP-2 again.",
    details: { ...common, token: marker.token },
    durationMs: performance.now() - started,
  };
}
