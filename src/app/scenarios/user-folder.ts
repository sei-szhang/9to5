import { signal } from "@preact/signals";
import { parseJson, type ScenarioFolder } from "./bundled";

/**
 * Your scenarios in `content/user/` on disk, through a folder the browser lets the game use
 * (File System Access, Chrome and Edge; SCR-050). The grant is kept in IndexedDB, so it survives a
 * reload; the browser may ask once more before the game can read it again ("Reconnect"). Browsers
 * without it keep your scenarios in browser storage instead (`browser.ts`).
 */

/** The parts of a file handle the game uses (a subset of `FileSystemFileHandle`). */
export interface FileEntry {
  readonly kind: "file";
  readonly name: string;
  getFile(): Promise<{
    readonly size: number;
    text(): Promise<string>;
    arrayBuffer(): Promise<ArrayBuffer>;
  }>;
  createWritable(): Promise<{
    write(data: string | Uint8Array): Promise<void>;
    close(): Promise<void>;
  }>;
}

/** The parts of a directory handle the game uses (a subset of `FileSystemDirectoryHandle`). */
export interface DirEntry {
  readonly kind: "directory";
  readonly name: string;
  entries(): AsyncIterable<[string, DirEntry | FileEntry]>;
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<DirEntry>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<FileEntry>;
  removeEntry(name: string, options?: { recursive?: boolean }): Promise<void>;
  queryPermission?(d: { mode: "read" | "readwrite" }): Promise<PermissionState>;
  requestPermission?(d: { mode: "read" | "readwrite" }): Promise<PermissionState>;
  resolve?(possibleDescendant: DirEntry | FileEntry): Promise<string[] | null>;
}

/** Where your scenarios are kept now. */
export type UserFolderState =
  /** `content/user/` is connected: Refresh reads it, Save and Delete change it. */
  | { readonly kind: "folder"; readonly name: string }
  /** A folder was connected before; the browser needs a click to allow it again. */
  | { readonly kind: "reconnect"; readonly name: string }
  /** No folder: scenarios are kept in this browser (it could connect one). */
  | { readonly kind: "browser"; readonly canConnect: boolean };

/** Files and folders that are never part of a scenario. */
const SKIP = /^[.~]|^node_modules$|^Thumbs\.db$/i;
/** Folder depth read inside a scenario folder (`lib/assets/x.glb` is depth 2). */
const MAX_DEPTH = 4;
/** File types a scenario folder holds. */
const TEXT_FILE = /\.(json|scnr)$/i;
const BINARY_FILE = /\.(glb|svg|png|jpe?g|mp3|ogg|wav|m4a)$/i;

/** The texts (JSON, `.scnr`) and binaries (GLB, pictures) of a folder tree, by path inside it. */
export interface FolderTree {
  readonly texts: Map<string, string>;
  readonly binaries: Map<string, Uint8Array>;
  /** Bytes of every file read or counted. */
  bytes: number;
}

/** Reads every scenario file under `dir` (paths relative to it, `/` separated). */
export async function readTree(dir: DirEntry, prefix = "", depth = 0): Promise<FolderTree> {
  const tree: FolderTree = { texts: new Map(), binaries: new Map(), bytes: 0 };
  for await (const [name, entry] of dir.entries()) {
    if (SKIP.test(name)) continue;
    const path = `${prefix}${name}`;
    if (entry.kind === "directory") {
      if (depth >= MAX_DEPTH) continue;
      const sub = await readTree(entry, `${path}/`, depth + 1);
      for (const [k, v] of sub.texts) tree.texts.set(k, v);
      for (const [k, v] of sub.binaries) tree.binaries.set(k, v);
      tree.bytes += sub.bytes;
      continue;
    }
    // Every file counts toward the size; only the kinds the game uses are read.
    const file = await entry.getFile();
    tree.bytes += file.size;
    if (TEXT_FILE.test(name)) {
      tree.texts.set(path, await file.text());
    } else if (BINARY_FILE.test(name)) {
      tree.binaries.set(path, new Uint8Array(await file.arrayBuffer()));
    }
  }
  return tree;
}

/** A folder tree as a scenario folder (texts that are not valid JSON are kept in `raw`). */
export function folderOfTree(id: string, tree: FolderTree): ScenarioFolder {
  const files = new Map<string, unknown>();
  const raw = new Map<string, string>();
  for (const [path, text] of tree.texts) {
    const doc = parseJson(text);
    if (doc !== undefined) files.set(path, doc);
    else raw.set(path, text);
  }
  return { id, files, assets: tree.binaries, raw, bytes: tree.bytes };
}

/** Every scenario folder directly inside `root` (`content/user/`), as `user/<name>`. */
export async function readUserFolders(root: DirEntry): Promise<ScenarioFolder[]> {
  const out: ScenarioFolder[] = [];
  for await (const [name, entry] of root.entries()) {
    if (entry.kind !== "directory" || SKIP.test(name)) continue;
    out.push(folderOfTree(`user/${name}`, await readTree(entry)));
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

/** A path inside a scenario folder that is safe to write (no `..`, no absolute paths). */
export function safePath(path: string): boolean {
  return (
    path.length > 0 &&
    path.split("/").every((p) => p !== "" && p !== "." && p !== ".." && !/[\\:*?"<>|]/.test(p))
  );
}

async function writeFile(dir: DirEntry, path: string, data: string | Uint8Array): Promise<void> {
  const parts = path.split("/");
  let at = dir;
  for (const part of parts.slice(0, -1)) at = await at.getDirectoryHandle(part, { create: true });
  const file = await at.getFileHandle(parts[parts.length - 1] ?? "", { create: true });
  const out = await file.createWritable();
  await out.write(data);
  await out.close();
}

/** Writes texts and binaries into `root/<name>/`, creating folders as needed. */
export async function writeScenarioFiles(
  root: DirEntry,
  name: string,
  texts: ReadonlyMap<string, string>,
  binaries: ReadonlyMap<string, Uint8Array> = new Map(),
): Promise<void> {
  const dir = await root.getDirectoryHandle(name, { create: true });
  for (const [path, text] of texts) if (safePath(path)) await writeFile(dir, path, text);
  for (const [path, data] of binaries) if (safePath(path)) await writeFile(dir, path, data);
}

/** Removes `root/<name>/` with everything in it. */
export async function removeScenarioDir(root: DirEntry, name: string): Promise<void> {
  await root.removeEntry(name, { recursive: true });
}

/**
 * The folder to use when the player picks one: `content/user/` itself, or the `user/` folder
 * inside a picked `content/` folder, or `content/user/` inside a picked repository folder.
 */
export async function userDirOf(picked: DirEntry): Promise<DirEntry> {
  const child = async (dir: DirEntry, name: string): Promise<DirEntry | undefined> => {
    for await (const [n, e] of dir.entries()) if (n === name && e.kind === "directory") return e;
    return undefined;
  };
  if (picked.name === "user") return picked;
  const content = picked.name === "content" ? picked : await child(picked, "content");
  if (content && ((await child(content, "test")) || (await child(content, "premade")))) {
    return (await child(content, "user")) ?? content.getDirectoryHandle("user", { create: true });
  }
  return picked;
}

// ---- Connection state -----------------------------------------------------------------------

const DB = "9to5-files";
const STORE = "handles";
const KEY = "content-user";

function openDb(): Promise<IDBDatabase> | undefined {
  if (typeof indexedDB === "undefined") return undefined;
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => {
      resolve(req.result);
    };
    req.onerror = () => {
      reject(req.error ?? new Error("IndexedDB failed"));
    };
  });
}

async function idb<T>(
  mode: IDBTransactionMode,
  run: (s: IDBObjectStore) => IDBRequest,
): Promise<T | undefined> {
  const db = await openDb()?.catch(() => undefined);
  if (!db) return undefined;
  return new Promise((resolve) => {
    const req = run(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => {
      resolve(req.result as T);
    };
    req.onerror = () => {
      resolve(undefined);
    };
  });
}

type Picker = (options: {
  id?: string;
  mode?: "read" | "readwrite";
  startIn?: unknown;
}) => Promise<DirEntry>;

/** The browser's folder picker, when it has one. */
export function folderPicker(): Picker | undefined {
  const w = globalThis as unknown as { showDirectoryPicker?: Picker };
  return typeof w.showDirectoryPicker === "function"
    ? w.showDirectoryPicker.bind(globalThis)
    : undefined;
}

let root: DirEntry | undefined;
let folders: ScenarioFolder[] = [];

/** Where scenarios are kept now; the Play list and the Scenario Inspector list show it. */
export const userFolderState = signal<UserFolderState>({
  kind: "browser",
  canConnect: folderPicker() !== undefined,
});

/** The connected `content/user/` folder, when the browser allows it now. */
export function userRoot(): DirEntry | undefined {
  return userFolderState.value.kind === "folder" ? root : undefined;
}

/** The scenario folders last read from `content/user/` (empty when none is connected). */
export function userFolders(): readonly ScenarioFolder[] {
  return userRoot() ? folders : [];
}

/** Re-reads `content/user/`; false when no folder is connected and allowed. */
export async function refreshUserFolder(): Promise<boolean> {
  const dir = userRoot();
  if (!dir) return false;
  try {
    folders = await readUserFolders(dir);
    return true;
  } catch {
    userFolderState.value = { kind: "reconnect", name: dir.name };
    return false;
  }
}

/** Uses `dir` as `content/user/` from now on (kept for the next visit). */
export async function useUserFolder(dir: DirEntry, remember = true): Promise<void> {
  root = dir;
  userFolderState.value = { kind: "folder", name: dir.name };
  if (remember) await idb("readwrite", (s) => s.put(dir, KEY));
  await refreshUserFolder();
}

/** Asks for a folder and uses it as `content/user/`; false when the player cancels. */
export async function connectUserFolder(): Promise<boolean> {
  const pick = folderPicker();
  if (!pick) return false;
  try {
    await useUserFolder(
      await userDirOf(await pick({ id: "9to5-content-user", mode: "readwrite" })),
    );
    return true;
  } catch {
    return false;
  }
}

/** Asks the browser to allow the remembered folder again (call from a click). */
export async function reconnectUserFolder(): Promise<boolean> {
  if (!root?.requestPermission) return false;
  const state = await root.requestPermission({ mode: "readwrite" }).catch(() => "denied" as const);
  if (state !== "granted") return false;
  await useUserFolder(root, false);
  return true;
}

/** Stops using the folder (scenarios are then kept in this browser). */
export async function disconnectUserFolder(): Promise<void> {
  root = undefined;
  folders = [];
  await idb("readwrite", (s) => s.delete(KEY));
  userFolderState.value = { kind: "browser", canConnect: folderPicker() !== undefined };
}

let restored: Promise<void> | undefined;

/** Picks up the folder connected on an earlier visit (once per page). */
export function restoreUserFolder(): Promise<void> {
  restored ??= (async () => {
    const dir = await idb<DirEntry>("readonly", (s) => s.get(KEY)).catch(() => undefined);
    if (!dir) return;
    root = dir;
    const state = await dir.queryPermission?.({ mode: "readwrite" }).catch(() => "prompt" as const);
    if (state === "granted") {
      userFolderState.value = { kind: "folder", name: dir.name };
      await refreshUserFolder();
    } else userFolderState.value = { kind: "reconnect", name: dir.name };
  })();
  return restored;
}

/** Words for where scenarios are saved now. */
export function storageLabel(state: UserFolderState): string {
  switch (state.kind) {
    case "folder":
      return `Saving to content/user (folder "${state.name}")`;
    case "reconnect":
      return `Saving in this browser until you reconnect "${state.name}"`;
    case "browser":
      return "Saving in this browser";
  }
}
