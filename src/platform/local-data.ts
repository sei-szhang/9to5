/**
 * What the game keeps in this browser outside its own database and the remembered folder. A new
 * place to keep something must be cleared here (test/security-storage.test.ts lists them).
 */

/** The start of every key the game puts in `localStorage` or `sessionStorage`. */
const PREFIX = "9to5";

/** The database the storage diagnostic writes its marker to. */
export const SPIKES_DB = "nine-to-five-spikes";

/** The stores of the page; other pages of the same site may share them. */
function pageStores(): Storage[] {
  try {
    return [localStorage, sessionStorage];
  } catch {
    return [];
  }
}

/** Removes the game's keys from the page's stores, and the diagnostic's database. */
export function clearPageData(stores: readonly Storage[] = pageStores()): void {
  for (const store of stores) {
    const ours = Array.from({ length: store.length }, (_, i) => store.key(i)).filter((key) =>
      key?.startsWith(PREFIX),
    );
    for (const key of ours) store.removeItem(key ?? "");
  }
  if (typeof indexedDB !== "undefined") indexedDB.deleteDatabase(SPIKES_DB);
}
