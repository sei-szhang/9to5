import { useEffect, useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import type { WorldSummary } from "./analyze";
import { easiestStoryFirst } from "./badges";
import { bundledFolders, summarizeFolder, type WorldFolder } from "./bundled";
import { browserFolders, loadBrowserFolders } from "./browser";
import { moveSavedPlans } from "./saved-plans";
import { restoreUserFolder, userFolders, userFolderState } from "./user-folder";

/**
 * Every world folder: the presets built into this file, then the ones kept in this browser,
 * then the ones read from the connected `content/user/` folder (which win on the same name).
 */
export function allFolders(): WorldFolder[] {
  const byId = new Map(bundledFolders().map((f) => [f.id, f] as const));
  for (const f of browserFolders()) byId.set(f.id, f);
  for (const f of userFolders()) byId.set(f.id, f);
  return [...byId.values()].sort(
    (a, b) =>
      Number(a.id.startsWith("user/")) - Number(b.id.startsWith("user/")) ||
      a.id.localeCompare(b.id),
  );
}

/** One world folder by id. */
export function folderById(id: string): WorldFolder | undefined {
  return allFolders().find((f) => f.id === id);
}

/** A folder's row, with where your own is kept. */
function rowOf(folder: WorldFolder, onDisk: ReadonlySet<string>): WorldSummary {
  const row = summarizeFolder(folder);
  if (row.source !== "user") return row;
  return { ...row, location: onDisk.has(folder.id) ? "disk" : "browser" };
}

/** The rows of every folder read so far. */
function currentRows(): WorldSummary[] {
  const onDisk = new Set(userFolders().map((f) => f.id));
  return easiestStoryFirst(allFolders().map((f) => rowOf(f, onDisk)));
}

/** Every world row: presets, then your own. */
export async function listWorlds(storage: StoragePort): Promise<WorldSummary[]> {
  await loadBrowserFolders(storage);
  await restoreUserFolder();
  await moveSavedPlans(storage, allFolders());
  return currentRows();
}

/** The world list, reloaded when `version` changes or the user folder connects. */
export function useWorlds(storage: StoragePort, version: number): readonly WorldSummary[] {
  const [rows, setRows] = useState<readonly WorldSummary[]>(currentRows);
  const state = userFolderState.value;
  useEffect(() => {
    void listWorlds(storage).then(setRows);
  }, [storage, version, state]);
  return rows;
}
