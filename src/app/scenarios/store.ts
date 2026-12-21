import type { StoragePort } from "../../core";
import { isPackageFile, PACKAGE_EXT } from "../../workweek";
import type { ScenarioSummary } from "./analyze";
import { deleteBrowserFolder, putBrowserFolder, storedFolder, type StoredFolder } from "./browser";
import type { ScenarioFolder } from "./bundled";
import { BLUEPRINT_FILE, metaFileOf, newMeta } from "./meta";
import { newBlueprintText } from "./template";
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

/** A folder name from a title: lower-case letters, digits, dash; "scenario" when nothing is left. */
export function folderName(title: string): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^\w.-]+/g, "-")
    .replace(/[._]+/g, "-")
    .replace(/^[^a-z0-9]+|-+$/g, "");
  return slug || "scenario";
}

/** `name`, or `name-2`, `name-3`, ... when a scenario with that id already exists. */
export function freeName(name: string, taken: ReadonlySet<string>): string {
  if (!taken.has(`user/${name}`)) return name;
  let n = 2;
  while (taken.has(`user/${name}-${String(n)}`)) n += 1;
  return `${name}-${String(n)}`;
}

/** Ids of every scenario folder now listed. */
export function takenIds(): Set<string> {
  return new Set(allFolders().map((f) => f.id));
}

/** The texts with the top-level `.scnr` renamed to `<name>.scnr` (it must match its folder). */
export function withPackageName(
  texts: ReadonlyMap<string, string>,
  name: string,
): Map<string, string> {
  const own = `${name}${PACKAGE_EXT}`;
  const pkg = [...texts.keys()].find(isPackageFile);
  if (pkg === undefined || pkg === own) return new Map(texts);
  return new Map([...texts].map(([k, v]) => [k === pkg ? own : k, v] as const));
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
  if (root) {
    // A scenario kept in this browser moves to disk whole on its first save after connecting.
    const whole = !isOnDisk(id) && base !== undefined;
    const texts = whole ? new Map([...textsOfFolder(base), ...changed]) : changed;
    const bins = new Map([...(whole ? base.assets : []), ...(assets ?? [])]);
    await writeScenarioFiles(root, name, texts, bins);
    if (kept) await deleteBrowserFolder(storage, id);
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

/** A scenario read for import: a name and its files by path in the folder. */
export interface ImportedScenario {
  readonly name: string;
  readonly texts: ReadonlyMap<string, string>;
  readonly assets: ReadonlyMap<string, Uint8Array>;
}

/**
 * Finds the scenario in a tree of files (a picked folder or an unzipped archive): the folder that
 * holds a `.scnr` at its top, with the paths made relative to it. `want` names the `.scnr` the
 * player picked; undefined when there is no such file.
 */
export function scenarioInTree(
  texts: ReadonlyMap<string, string>,
  assets: ReadonlyMap<string, Uint8Array>,
  want?: string,
): ImportedScenario | undefined {
  const pkgs = [...texts.keys()].filter(
    (p) => p.endsWith(PACKAGE_EXT) && (want === undefined || p.split("/").pop() === want),
  );
  const pkg = pkgs.sort((a, b) => a.split("/").length - b.split("/").length)[0];
  if (pkg === undefined) return undefined;
  const dir = pkg.slice(0, pkg.lastIndexOf("/") + 1);
  const inside = <T>(m: ReadonlyMap<string, T>): Map<string, T> =>
    new Map(
      [...m].filter(([k]) => k.startsWith(dir)).map(([k, v]) => [k.slice(dir.length), v] as const),
    );
  const name = (pkg.split("/").pop() ?? "imported").slice(0, -PACKAGE_EXT.length);
  return { name, texts: inside(texts), assets: inside(assets) };
}

/** Copies an imported scenario into a new user scenario; returns its id. */
export async function importScenario(
  storage: StoragePort,
  imported: ImportedScenario,
): Promise<string> {
  const name = freeName(folderName(imported.name), takenIds());
  await saveFolder(storage, `user/${name}`, withPackageName(imported.texts, name), imported.assets);
  return `user/${name}`;
}

/** Copies a scenario (a preset, say) into a new user scenario with the texts given. */
export async function copyScenario(
  storage: StoragePort,
  from: ScenarioSummary,
  texts: ReadonlyMap<string, string>,
): Promise<string> {
  const folder = folderById(from.id);
  const name = freeName(folderName(from.name), takenIds());
  await saveFolder(storage, `user/${name}`, withPackageName(texts, name), folder?.assets);
  return `user/${name}`;
}

/**
 * Deletes a scenario completely: the saved browser plan, or the user folder with every file in it
 * (on disk when it is in the connected folder, and any copy in this browser). Returns what
 * happened, in words.
 */
export async function deleteScenario(
  storage: StoragePort,
  row: ScenarioSummary,
): Promise<string | undefined> {
  if (row.source === "saved") {
    await storage.deleteBuilding(row.id);
    return undefined;
  }
  if (row.source !== "user") return undefined;
  const root = userRoot();
  const inBrowser = await deleteBrowserFolder(storage, row.id);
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
  return inBrowser ? `Deleted ${row.name} from this browser.` : undefined;
}
