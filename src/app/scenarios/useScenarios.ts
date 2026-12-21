import { useEffect, useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import { listPlayable } from "../play/building-catalog";
import { summarizeScenario, type ScenarioSummary } from "./analyze";
import { bundledFolders, summarizeFolder, type ScenarioFolder } from "./bundled";
import { browserFolders, loadBrowserFolders } from "./browser";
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

/** Every scenario row: presets, then your own, then floor plans saved in this browser. */
export async function listScenarios(storage: StoragePort): Promise<ScenarioSummary[]> {
  await loadBrowserFolders(storage);
  await restoreUserFolder();
  const folders = allFolders().map(summarizeFolder);
  const saved = (await listPlayable(storage)).map((b) =>
    withFloorplan(
      summarizeScenario({
        id: b.id,
        name: b.name,
        description: b.description,
        source: "saved",
        files: new Map(),
      }),
      b.floors,
    ),
  );
  return [...folders, ...saved];
}

/** A saved building is a lone floor plan. */
function withFloorplan(s: ScenarioSummary, floors: number): ScenarioSummary {
  return {
    ...s,
    floors,
    elements: {
      ...s.elements,
      floorplan: {
        id: "floorplan",
        present: true,
        files: [{ name: "floorplan spec", present: true }],
      },
    },
  };
}

/** The scenario list, reloaded when `version` changes or the user folder connects. */
export function useScenarios(storage: StoragePort, version: number): readonly ScenarioSummary[] {
  const [rows, setRows] = useState<readonly ScenarioSummary[]>(allFolders().map(summarizeFolder));
  const state = userFolderState.value;
  useEffect(() => {
    void listScenarios(storage).then(setRows);
  }, [storage, version, state]);
  return rows;
}
