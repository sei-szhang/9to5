import type { StoragePort } from "../../core";
import type { ScenarioSummary } from "./analyze";
import { deleteBrowserFolder, putBrowserFolder, storedFolder, type StoredFolder } from "./browser";
import type { ScenarioFolder } from "./bundled";
import { deleteLiveFolder, hideScenario, toBase64, userFolderPath, writeLiveFolder } from "./live";
import { META_FILE, newMeta } from "./meta";
import { newFloorPlanText } from "./template";
import { allFolders, folderById } from "./useScenarios";

/** Where a write went: the `content/user/` folder on disk (local server) or this browser. */
export type SavedTo = "disk" | "browser";

/** Pretty JSON text of every file of a folder, by name. */
export function textsOfFolder(folder: ScenarioFolder): Map<string, string> {
  return new Map([...folder.files].map(([n, d]) => [n, JSON.stringify(d, null, 2)] as const));
}

const toRecord = <T>(m: ReadonlyMap<string, T>): Record<string, T> => Object.fromEntries(m);

/** A folder name from a title: lower-case letters, digits, dash; "scenario" when nothing is left. */
export function folderName(title: string): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^\w.-]+/g, "-")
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

/**
 * Writes `changed` (file name → text) into the user scenario `id`. The local server writes just
 * those files; without it the whole folder (the base folder with the changes) is kept in this
 * browser. `assets` are GLBs by path, for a folder that is new.
 */
export async function saveFolder(
  storage: StoragePort,
  id: string,
  changed: ReadonlyMap<string, string>,
  assets?: ReadonlyMap<string, Uint8Array>,
): Promise<SavedTo> {
  const assetsB64 = assets ? Object.fromEntries([...assets].map(([k, v]) => [k, toBase64(v)])) : {};
  if (await writeLiveFolder(id, toRecord(changed), assetsB64)) return "disk";
  const base = folderById(id);
  const kept: StoredFolder | undefined = storedFolder(id);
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
  return where === "disk"
    ? `Saved to ${userFolderPath()}/${id.replace(/^user\//, "")}.`
    : "Saved in this browser (the local server is not running, so content/user/ was not written). " +
        "Use Export zip to get the files.";
}

/** Creates a new user scenario holding `scenario.json` and a small starting floor plan. */
export async function createScenario(storage: StoragePort, title: string): Promise<string> {
  const name = freeName(folderName(title), takenIds());
  const today = new Date().toISOString().slice(0, 10);
  const files = new Map([
    [META_FILE, JSON.stringify(newMeta(title.trim() || "New scenario", today), null, 2)],
    ["floorplan.json", newFloorPlanText(title.trim() || "New scenario")],
  ]);
  await saveFolder(storage, `user/${name}`, files);
  return `user/${name}`;
}

/** Picks the scenario files out of the files of a chosen folder (`webkitRelativePath`). */
export async function readImport(
  files: readonly File[],
): Promise<
  { name: string; texts: Map<string, string>; assets: Map<string, Uint8Array> } | undefined
> {
  const texts = new Map<string, string>();
  const assets = new Map<string, Uint8Array>();
  let root = "";
  for (const file of files) {
    const parts = (file.webkitRelativePath || file.name).split("/");
    root = parts.length > 1 ? (parts[0] ?? "") : root;
    const rel = parts.slice(1);
    if (rel.length === 1 && /^[\w][\w.-]*\.json$/.test(rel[0] ?? "")) {
      texts.set(rel[0] ?? "", await file.text());
    } else if (
      rel.length === 2 &&
      rel[0] === "furnishing-assets" &&
      /^[\w][\w.-]*\.glb$/.test(rel[1] ?? "")
    ) {
      assets.set(rel.join("/"), new Uint8Array(await file.arrayBuffer()));
    }
  }
  return texts.size === 0 ? undefined : { name: root || "imported", texts, assets };
}

/** Copies the files of a chosen folder into a new user scenario; returns its id. */
export async function importScenario(
  storage: StoragePort,
  imported: { name: string; texts: Map<string, string>; assets: Map<string, Uint8Array> },
): Promise<string> {
  const name = freeName(folderName(imported.name), takenIds());
  const texts = new Map(imported.texts);
  if (!texts.has(META_FILE)) {
    const today = new Date().toISOString().slice(0, 10);
    texts.set(META_FILE, JSON.stringify(newMeta(imported.name, today), null, 2));
  }
  await saveFolder(storage, `user/${name}`, texts, imported.assets);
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
  await saveFolder(storage, `user/${name}`, texts, folder?.assets);
  return `user/${name}`;
}

/**
 * Deletes a scenario completely: the saved browser plan, or the user folder with every file in it.
 * Without the local server a folder that is only in this browser is removed; a folder built into
 * this file can only be hidden. Returns what happened, in words.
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
  const result = await deleteLiveFolder(row.id);
  const inBrowser = await deleteBrowserFolder(storage, row.id);
  if (result.status === "failed") return `${row.name} was not fully deleted: ${result.message}`;
  if (result.status === "deleted") return `Deleted ${row.name} and all its files.`;
  if (inBrowser && !bundledHas(row.id)) return `Deleted ${row.name} from this browser.`;
  await hideScenario(storage, row.id);
  return `${row.name} is hidden in this browser. The local server is not running, so its files stay in ${userFolderPath()}; run \`npm run dev\` or \`npm run serve\` and delete it again to remove them.`;
}

const bundledHas = (id: string): boolean => allFolders().some((f) => f.id === id);
