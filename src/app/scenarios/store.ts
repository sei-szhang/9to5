import type { StoragePort } from "../../core";
import { isPackageFile } from "../../workweek";
import type { ScenarioSummary } from "./analyze";
import { deleteBrowserFolder, putBrowserFolder, storedFolder, type StoredFolder } from "./browser";
import { BLUEPRINT_FILE, metaFileOf, newMeta } from "./meta";
import { folderName, freeName } from "./names";
import { newBlueprintText } from "./template";
import { summarizeFolder, withSongs, type ScenarioFolder } from "./bundled";
import { allFolders, folderById } from "./useScenarios";
import {
  refreshUserFolder,
  removeScenarioDir,
  userFolders,
  userRoot,
  writeScenarioFiles,
} from "./user-folder";

/** Where a write went: the connected `content/user/` folder, or this browser. */
export type SavedTo = "folder" | "browser";

/** Pretty JSON text of every file of a folder, by path. */
export function textsOfFolder(folder: ScenarioFolder): Map<string, string> {
  const parsed = [...folder.files].map(([n, d]) => [n, JSON.stringify(d, null, 2)] as const);
  return new Map([...parsed, ...(folder.raw ?? [])]);
}

const toRecord = <T>(m: ReadonlyMap<string, T>): Record<string, T> => Object.fromEntries(m);

/** Bytes as base64 (for browser storage). */
export function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

/** Ids of every scenario folder now listed. */
export function takenIds(): Set<string> {
  return new Set(allFolders().map((f) => f.id));
}

const isOnDisk = (id: string): boolean => userFolders().some((f) => f.id === id);

/**
 * Writes `changed` (path → text) into the user scenario `id`: into `content/user/<name>/` when
 * that folder is connected, else into this browser (the whole folder, the base with the changes).
 * `assets` are GLBs by path, for a folder that is new.
 */
export async function saveFolder(
  storage: StoragePort,
  id: string,
  changed: ReadonlyMap<string, string>,
  assets?: ReadonlyMap<string, Uint8Array>,
): Promise<SavedTo> {
  const name = id.replace(/^user\//, "");
  const base = folderById(id);
  const kept: StoredFolder | undefined = storedFolder(id);
  const root = userRoot();
  // A scenario kept in this browser stays there until it is moved (SCR-842).
  if (root && (isOnDisk(id) || kept === undefined)) {
    const whole = !isOnDisk(id) && base !== undefined;
    const texts = whole ? new Map([...textsOfFolder(base), ...changed]) : changed;
    const bins = new Map([...(whole ? base.assets : []), ...(assets ?? [])]);
    await writeScenarioFiles(root, name, texts, bins);
    await refreshUserFolder();
    return "folder";
  }
  const assetsB64 = assets ? Object.fromEntries([...assets].map(([k, v]) => [k, toBase64(v)])) : {};
  const files = kept ? { ...kept.files } : base ? toRecord(textsOfFolder(base)) : {};
  const keptAssets = kept
    ? kept.assets
    : base
      ? Object.fromEntries([...base.assets].map(([k, v]) => [k, toBase64(v)]))
      : {};
  await putBrowserFolder(storage, id, {
    files: { ...files, ...toRecord(changed) },
    assets: { ...keptAssets, ...assetsB64 },
  });
  return "browser";
}

/** Words for where a save went. */
export function savedNote(where: SavedTo, id: string): string {
  return where === "folder"
    ? `Saved to content/user/${id.replace(/^user\//, "")}.`
    : "Saved in this browser. Connect your content/user folder to save files on disk, or use " +
        "Export zip to get them.";
}

/** Creates a new user scenario holding `<name>.scnr` and a small starting blueprint. */
export async function createScenario(storage: StoragePort, title: string): Promise<string> {
  const name = freeName(folderName(title), takenIds());
  const today = new Date().toISOString().slice(0, 10);
  const id = `user/${name}`;
  const files = new Map([
    [metaFileOf(id), JSON.stringify(newMeta(title.trim() || "New scenario", today), null, 2)],
    [BLUEPRINT_FILE, newBlueprintText(title.trim() || "New scenario")],
  ]);
  await saveFolder(storage, id, files);
  return id;
}

/** "Office (copy)", or "Office (copy 2)", ...: a title no listed scenario has. */
export function copyTitle(name: string, taken: ReadonlySet<string>): string {
  const base = name.replace(/ \(copy(?: \d+)?\)$/, "");
  let title = `${base} (copy)`;
  for (let n = 2; taken.has(title); n += 1) title = `${base} (copy ${String(n)})`;
  return title;
}

/** The `.scnr` text of a copy: its own title, changed now. A broken text is kept as it is. */
function retitled(text: string | undefined, title: string): string {
  const now = new Date().toISOString();
  if (text === undefined) return JSON.stringify(newMeta(title, now.slice(0, 10)), null, 2);
  try {
    const doc = JSON.parse(text) as Record<string, unknown>;
    return JSON.stringify({ ...doc, name: title, modified: now }, null, 2);
  } catch {
    return text;
  }
}

/** Copies any scenario, with all its files, into a new one of yours under a new name. */
export async function copyScenario(
  storage: StoragePort,
  from: ScenarioSummary,
): Promise<{ readonly id: string; readonly title: string; readonly where: SavedTo }> {
  const found = folderById(from.id);
  if (!found) throw new Error(`There is no scenario called ${from.id}.`);
  const folder = await withSongs(found);
  const titles = new Set(allFolders().map((f) => summarizeFolder(f).name));
  const title = copyTitle(from.name, titles);
  const name = freeName(folderName(title), takenIds());
  const id = `user/${name}`;
  const texts = textsOfFolder(folder);
  const old = [...texts.keys()].find(isPackageFile);
  const meta = retitled(old === undefined ? undefined : texts.get(old), title);
  if (old !== undefined) texts.delete(old);
  texts.set(metaFileOf(id), meta);
  const where = await saveFolder(storage, id, texts, folder.assets);
  return { id, title, where };
}

/**
 * Deletes one of your scenarios where the list shows it: the folder in the connected
 * `content/user/` with every file in it, else the copy in this browser. Returns what happened, in
 * words.
 */
export async function deleteScenario(
  storage: StoragePort,
  row: ScenarioSummary,
): Promise<string | undefined> {
  if (row.source !== "user") return undefined;
  const root = userRoot();
  if (root && isOnDisk(row.id)) {
    try {
      await removeScenarioDir(root, row.id.replace(/^user\//, ""));
    } catch (error) {
      await refreshUserFolder();
      return `${row.name} was not fully deleted: ${error instanceof Error ? error.message : String(error)}`;
    }
    await refreshUserFolder();
    return `Deleted ${row.name} and all its files from content/user.`;
  }
  return (await deleteBrowserFolder(storage, row.id))
    ? `Deleted ${row.name} from this browser.`
    : undefined;
}
