import { useEffect, useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import type { ScenarioSummary } from "./analyze";
import { bundledFolders, summarizeFolder, type ScenarioFolder } from "./bundled";
import { browserFolders, loadBrowserFolders } from "./browser";
import { moveSavedPlans } from "./saved-plans";
import { restoreUserFolder, userFolders, userFolderState } from "./user-folder";

/**
 * Every scenario folder: the presets built into this file, then the ones kept in this browser,
 * then the ones read from the connected `content/user/` folder (which win on the same name).
 */
export function allFolders(): ScenarioFolder[] {
  const byId = new Map(bundledFolders().map((f) => [f.id, f] as const));
  for (const f of browserFolders()) byId.set(f.id, f);
  for (const f of userFolders()) byId.set(f.id, f);
  return [...byId.values()].sort(
    (a, b) =>
      Number(a.id.startsWith("user/")) - Number(b.id.startsWith("user/")) ||
      a.id.localeCompare(b.id),
  );
}

/** One scenario folder by id. */
export function folderById(id: string): ScenarioFolder | undefined {
  return allFolders().find((f) => f.id === id);
}

/** A folder's row, with where your own is kept. */
function rowOf(folder: ScenarioFolder, onDisk: ReadonlySet<string>): ScenarioSummary {
  const row = summarizeFolder(folder);
  if (row.source !== "user") return row;
  return { ...row, location: onDisk.has(folder.id) ? "disk" : "browser" };
}

/** The rows of every folder read so far. */
function currentRows(): ScenarioSummary[] {
  const onDisk = new Set(userFolders().map((f) => f.id));
  return allFolders().map((f) => rowOf(f, onDisk));
}

/** Every scenario row: presets, then your own. */
export async function listScenarios(storage: StoragePort): Promise<ScenarioSummary[]> {
  await loadBrowserFolders(storage);
  await restoreUserFolder();
  await moveSavedPlans(storage, allFolders());
  return currentRows();
}

/** The scenario list, reloaded when `version` changes or the user folder connects. */
export function useScenarios(storage: StoragePort, version: number): readonly ScenarioSummary[] {
  const [rows, setRows] = useState<readonly ScenarioSummary[]>(currentRows);
  const state = userFolderState.value;
  useEffect(() => {
    void listScenarios(storage).then(setRows);
  }, [storage, version, state]);
  return rows;
}
