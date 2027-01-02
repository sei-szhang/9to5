import type { StoragePort } from "../../core";
import { isPackageFile, packageName } from "../../workweek";
import { browserFolders, deleteBrowserFolder, loadBrowserFolders, storedFolder } from "./browser";
import { folderName, freeName } from "./names";
import { PROGRESS_FILE, PROGRESS_PREFIX } from "./progress";
import {
  refreshUserFolder,
  removeWorldDir,
  userRoot,
  writeWorldFiles,
  type DirEntry,
} from "./user-folder";

/** How moving one world out of the browser went. */
export type MoveResult =
  | { readonly moved: true; readonly id: string }
  | { readonly moved: false; readonly message: string };

/** Ids of the worlds kept in this browser, whether or not a folder of that name exists. */
export async function browserWorlds(storage: StoragePort): Promise<readonly string[]> {
  await loadBrowserFolders(storage);
  return browserFolders().map((f) => f.id);
}

async function exists(root: DirEntry, name: string): Promise<boolean> {
  try {
    await root.getDirectoryHandle(name);
    return true;
  } catch (error) {
    // A file of that name is in the way just as a folder is.
    return !(error instanceof DOMException && error.name === "NotFoundError");
  }
}

/** A folder name nothing in `content/user/` or among the other browser worlds has. */
async function unusedName(root: DirEntry, id: string): Promise<string> {
  const own = id.replace(/^user\//, "");
  const taken = new Set(browserFolders().flatMap((f) => (f.id === id ? [] : [f.id])));
  let name = freeName(own, taken);
  while (await exists(root, name)) {
    taken.add(`user/${name}`);
    name = freeName(folderName(own), taken);
  }
  return name;
}

async function readBytes(dir: DirEntry, path: string): Promise<Uint8Array> {
  const parts = path.split("/");
  let at = dir;
  for (const part of parts.slice(0, -1)) at = await at.getDirectoryHandle(part);
  const file = await (await at.getFileHandle(parts[parts.length - 1] ?? "")).getFile();
  return new Uint8Array(await file.arrayBuffer());
}

/** Throws unless every file reads back from disk exactly as it was written. */
async function verify(dir: DirEntry, files: ReadonlyMap<string, Uint8Array>): Promise<void> {
  for (const [path, data] of files) {
    const read = await readBytes(dir, path);
    if (read.length !== data.length || read.some((b, i) => b !== data[i])) {
      throw new Error(`${path} did not read back as written`);
    }
  }
}

/** A world's text files for its new id: its own package file takes the new name. */
function renamedTexts(
  files: Readonly<Record<string, string>>,
  from: string,
  to: string,
): Map<string, string> {
  const own = packageName(from);
  const rename = (path: string): string =>
    path === own && isPackageFile(path) ? packageName(to) : path;
  return new Map(Object.entries(files).map(([k, v]) => [rename(k), v]));
}

/** Writes a world's files into the folder `name` under `root` and reads every one back. */
async function writeVerified(
  root: DirEntry,
  name: string,
  texts: ReadonlyMap<string, string>,
  assets: ReadonlyMap<string, Uint8Array>,
): Promise<void> {
  await writeWorldFiles(root, name, texts, assets);
  const enc = new TextEncoder();
  await verify(
    await root.getDirectoryHandle(name),
    new Map([...[...texts].map(([k, v]) => [k, enc.encode(v)] as const), ...assets]),
  );
}

/**
 * Moves a world kept in this browser, with its records, into the connected `content/user/`
 * folder. It goes into a new folder (never one that exists), and the browser copy is removed only
 * after every file has been written and read back.
 */
export async function moveToFolder(storage: StoragePort, id: string): Promise<MoveResult> {
  await loadBrowserFolders(storage);
  const root = userRoot();
  const stored = storedFolder(id);
  const folder = browserFolders().find((f) => f.id === id);
  if (!root || !stored || !folder) {
    return { moved: false, message: "Connect your content/user folder first." };
  }
  let made: string | undefined;
  try {
    const name = await unusedName(root, id);
    const to = `user/${name}`;
    const texts = renamedTexts(stored.files, id, to);
    const records = await (await storage.getImage(`${PROGRESS_PREFIX}${id}`))?.text();
    if (records !== undefined) texts.set(PROGRESS_FILE, records);
    made = name;
    await writeVerified(root, name, texts, folder.assets);
    await deleteBrowserFolder(storage, id);
    if (records !== undefined) await storage.deleteImage(`${PROGRESS_PREFIX}${id}`);
    await refreshUserFolder();
    return { moved: true, id: to };
  } catch (error) {
    // The folder is new, so removing what was written of it loses nothing.
    if (made !== undefined) await removeWorldDir(root, made).catch(() => undefined);
    await refreshUserFolder();
    return { moved: false, message: error instanceof Error ? error.message : String(error) };
  }
}

/** Moves every world kept in this browser; returns what happened, in words. */
export async function moveAllToFolder(storage: StoragePort): Promise<string> {
  let moved = 0;
  const failed: string[] = [];
  for (const id of await browserWorlds(storage)) {
    const out = await moveToFolder(storage, id);
    if (out.moved) moved += 1;
    else failed.push(`${id.replace(/^user\//, "")} stayed in the browser: ${out.message}`);
  }
  const done = `Moved ${String(moved)} world${moved === 1 ? "" : "s"} to content/user.`;
  return [done, ...failed].join(" ");
}
