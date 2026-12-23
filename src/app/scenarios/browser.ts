import type { StoragePort } from "../../core";
import type { ScenarioFolder } from "./bundled";

/**
 * Scenarios kept in this browser: where Save, Create and Import write when no `content/user/`
 * folder is connected (SCR-050). They are listed as `user/<name>` beside the
 * folders of `content/user/`. Texts are stored as written, so a file the author broke is kept.
 */
export const BROWSER_FOLDERS_KEY = "scenarios:browser";
const KEY = BROWSER_FOLDERS_KEY;

/** A stored folder: file name → text, asset path → base64. */
export interface StoredFolder {
  readonly files: Record<string, string>;
  readonly assets: Record<string, string>;
}

let stored: Record<string, StoredFolder> = {};
/** The text `stored` was read from or written as; undefined when the two may differ. */
let storedText: string | undefined;
/**
 * Folders already parsed, by what is stored. Every list row asks for the folders, and decoding
 * megabytes of assets each time made the Play list take seconds (SCR-1400).
 */
const parsed = new WeakMap<StoredFolder, ScenarioFolder>();

function fromBase64(text: string): Uint8Array {
  // A plain loop: `Uint8Array.from` with a callback is many times slower on megabytes.
  const bin = atob(text);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

/** Reads the stored folders from browser storage (call before listing). */
export async function loadBrowserFolders(storage: StoragePort): Promise<void> {
  try {
    const text = (await (await storage.getImage(KEY))?.text()) ?? "";
    if (text === storedText) return;
    const doc: unknown = text ? JSON.parse(text) : {};
    stored =
      typeof doc === "object" && doc !== null && !Array.isArray(doc)
        ? (doc as Record<string, StoredFolder>)
        : {};
    storedText = text;
  } catch {
    stored = {};
    storedText = undefined;
  }
}

async function persist(storage: StoragePort): Promise<void> {
  const text = JSON.stringify(stored);
  storedText = undefined; // a failed write is read again, as what is really stored
  await storage.putImage(KEY, new Blob([text], { type: "application/json" }));
  storedText = text;
}

/**
 * The folders stored in this browser, parsed like the ones read from disk. A folder is parsed once
 * and then shared, so callers must not change it.
 */
export function browserFolders(): ScenarioFolder[] {
  return Object.entries(stored).map(([id, f]) => {
    const known = parsed.get(f);
    if (known?.id === id) return known;
    const files = new Map<string, unknown>();
    const raw = new Map<string, string>();
    let bytes = 0;
    for (const [name, text] of Object.entries(f.files)) {
      bytes += new TextEncoder().encode(text).length;
      try {
        files.set(name, JSON.parse(text));
      } catch {
        raw.set(name, text); // invalid JSON: the editor loads it as text (SCR-131)
      }
    }
    const assets = new Map(Object.entries(f.assets).map(([k, v]) => [k, fromBase64(v)]));
    for (const data of assets.values()) bytes += data.length;
    const folder = { id, files, raw, assets, bytes };
    parsed.set(f, folder);
    return folder;
  });
}

/** One stored folder by id (raw texts), or undefined. */
export function storedFolder(id: string): StoredFolder | undefined {
  return stored[id];
}

/** Stores a whole folder, replacing any earlier one with that id. */
export async function putBrowserFolder(
  storage: StoragePort,
  id: string,
  folder: StoredFolder,
): Promise<void> {
  stored = { ...stored, [id]: folder };
  await persist(storage);
}

/** Removes a stored folder; true when there was one. */
export async function deleteBrowserFolder(storage: StoragePort, id: string): Promise<boolean> {
  if (!(id in stored)) return false;
  stored = Object.fromEntries(Object.entries(stored).filter(([k]) => k !== id));
  await persist(storage);
  return true;
}
