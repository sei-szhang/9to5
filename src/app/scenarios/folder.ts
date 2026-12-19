import type { StoragePort } from "../../core";
import type { ScenarioFolder } from "./bundled";

/** A folder the player chose (not bundled): kept in memory for this page only. */
const chosen = new Map<string, ScenarioFolder>();

/** The id prefix of chosen folders in Play routes (`#/play/folder:<name>`). */
export const FOLDER_PREFIX = "folder:";

/**
 * Reads a chosen directory (an `<input webkitdirectory>` file list) into scenario folders: every
 * directory that holds JSON files is one scenario. Unreadable or non-JSON files are skipped.
 */
export async function readFolders(list: Iterable<File>): Promise<ScenarioFolder[]> {
  const docs = new Map<string, Map<string, unknown>>();
  const assets = new Map<string, Map<string, Uint8Array>>();
  for (const file of list) {
    const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    const parts = rel.split("/");
    const name = parts.pop() ?? file.name;
    const dir = parts.join("/");
    if (name.endsWith(".json")) {
      try {
        const map = docs.get(dir) ?? new Map<string, unknown>();
        map.set(name, JSON.parse(await file.text()));
        docs.set(dir, map);
      } catch {
        /* not valid JSON: the scenario will list the file as missing */
      }
    } else if (name.endsWith(".glb") && parts.at(-1) === "furnishing-assets") {
      const owner = parts.slice(0, -1).join("/");
      const map = assets.get(owner) ?? new Map<string, Uint8Array>();
      map.set(`furnishing-assets/${name}`, new Uint8Array(await file.arrayBuffer()));
      assets.set(owner, map);
    }
  }
  const out: ScenarioFolder[] = [];
  for (const [dir, files] of docs) {
    const id = `${FOLDER_PREFIX}${dir === "" ? "folder" : dir}`;
    const folder = { id, files, assets: assets.get(dir) ?? new Map<string, Uint8Array>() };
    chosen.set(id, folder);
    out.push(folder);
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

/** A previously chosen folder by id. */
export function chosenFolder(id: string): ScenarioFolder | undefined {
  return chosen.get(id);
}

/** Every folder chosen so far, in id order. */
export function chosenFolders(): ScenarioFolder[] {
  return [...chosen.values()].sort((a, b) => a.id.localeCompare(b.id));
}

const INDEX_KEY = "scenario-folders:index";
const folderKey = (id: string): string => `scenario-folder:${id}`;
let restored = false;

async function readBlobJson(storage: StoragePort, key: string): Promise<unknown> {
  const text = await (await storage.getImage(key))?.text();
  return text ? (JSON.parse(text) as unknown) : undefined;
}

async function writeIndex(storage: StoragePort, ids: readonly string[]): Promise<void> {
  await storage.putImage(INDEX_KEY, new Blob([JSON.stringify(ids)], { type: "application/json" }));
}

async function indexIds(storage: StoragePort): Promise<string[]> {
  const ids = await readBlobJson(storage, INDEX_KEY).catch(() => undefined);
  return Array.isArray(ids) ? ids.filter((i): i is string => typeof i === "string") : [];
}

function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function fromBase64(text: string): Uint8Array {
  const bin = atob(text);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** Remembers chosen folders in browser storage so they survive a reload. */
export async function persistFolders(
  storage: StoragePort,
  folders: readonly ScenarioFolder[],
): Promise<void> {
  const ids = new Set(await indexIds(storage));
  for (const f of folders) {
    const body = {
      files: Object.fromEntries(f.files),
      assets: Object.fromEntries([...f.assets].map(([k, v]) => [k, toBase64(v)])),
    };
    await storage.putImage(
      folderKey(f.id),
      new Blob([JSON.stringify(body)], { type: "application/json" }),
    );
    ids.add(f.id);
  }
  await writeIndex(storage, [...ids]);
}

/** Loads remembered folders into memory, once per page. */
export async function restoreFolders(storage: StoragePort): Promise<void> {
  if (restored) return;
  restored = true;
  for (const id of await indexIds(storage)) {
    const body = (await readBlobJson(storage, folderKey(id)).catch(() => undefined)) as
      { files?: Record<string, unknown>; assets?: Record<string, string> } | undefined;
    if (!body?.files || chosen.has(id)) continue;
    chosen.set(id, {
      id,
      files: new Map(Object.entries(body.files)),
      assets: new Map(Object.entries(body.assets ?? {}).map(([k, v]) => [k, fromBase64(v)])),
    });
  }
}

/** Forgets a chosen folder (the blob store has no delete, so its data is blanked). */
export async function forgetFolder(storage: StoragePort, id: string): Promise<void> {
  chosen.delete(id);
  await storage.putImage(folderKey(id), new Blob([], { type: "application/json" }));
  await writeIndex(
    storage,
    (await indexIds(storage)).filter((i) => i !== id),
  );
}
