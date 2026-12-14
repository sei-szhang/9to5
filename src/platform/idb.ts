/** Promise wrappers around the IndexedDB request API. */

/** Store names used by the app database. M2 adds buildings, profiles, images, packs, saves. */
export const IDB_STORES = { settings: "settings" } as const;

/** Resolves when an IndexedDB request succeeds. */
export function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error ?? new Error("IndexedDB request failed"));
    };
  });
}

/** Opens (and upgrades) a database. */
export function openDatabase(
  name: string,
  version: number,
  upgrade: (db: IDBDatabase, oldVersion: number) => void,
): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, version);
    request.onupgradeneeded = (event) => {
      upgrade(request.result, event.oldVersion);
    };
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error ?? new Error(`Cannot open IndexedDB "${name}"`));
    };
    request.onblocked = () => {
      reject(new Error(`IndexedDB "${name}" is blocked by another tab`));
    };
  });
}

/** Runs one get in a read-only transaction. */
export async function idbGet(db: IDBDatabase, store: string, key: IDBValidKey): Promise<unknown> {
  return requestToPromise(db.transaction(store, "readonly").objectStore(store).get(key));
}

/** Runs one put in a read-write transaction and waits for commit. */
export async function idbPut(
  db: IDBDatabase,
  store: string,
  key: IDBValidKey,
  value: unknown,
): Promise<void> {
  const tx = db.transaction(store, "readwrite");
  tx.objectStore(store).put(value, key);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => {
      resolve();
    };
    tx.onerror = () => {
      reject(tx.error ?? new Error("IndexedDB transaction failed"));
    };
    tx.onabort = () => {
      reject(tx.error ?? new Error("IndexedDB transaction aborted"));
    };
  });
}
