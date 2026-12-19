import { useEffect, useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import { listPlayable } from "../play/building-catalog";
import { summarizeScenario, type ScenarioSummary } from "./analyze";
import { bundledFolders, summarizeFolder, type ScenarioFolder } from "./bundled";
import { hiddenIds, liveFolder, liveFolders } from "./live";

/** The bundled folders with the live ones (read through the local server) taking their place. */
export function allFolders(): ScenarioFolder[] {
  const byId = new Map(bundledFolders().map((f) => [f.id, f] as const));
  for (const f of liveFolders()) byId.set(f.id, f);
  return [...byId.values()].sort(
    (a, b) =>
      Number(a.id.startsWith("user/")) - Number(b.id.startsWith("user/")) ||
      a.id.localeCompare(b.id),
  );
}

/** One scenario folder by id: live first, then bundled. */
export function folderById(id: string): ScenarioFolder | undefined {
  return liveFolder(id) ?? allFolders().find((f) => f.id === id);
}

/** Every scenario row: presets, then your own, then floor plans saved in this browser. */
export async function listScenarios(storage: StoragePort): Promise<ScenarioSummary[]> {
  const hidden = await hiddenIds(storage);
  const folders = allFolders()
    .filter((f) => !hidden.has(f.id))
    .map(summarizeFolder);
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

/** The scenario list, reloaded when `version` changes. */
export function useScenarios(storage: StoragePort, version: number): readonly ScenarioSummary[] {
  const [rows, setRows] = useState<readonly ScenarioSummary[]>(allFolders().map(summarizeFolder));
  useEffect(() => {
    void listScenarios(storage).then(setRows);
  }, [storage, version]);
  return rows;
}
