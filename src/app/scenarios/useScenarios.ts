import { useEffect, useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import { listPlayable } from "../play/building-catalog";
import { summarizeScenario, type ScenarioSummary } from "./analyze";
import { bundledSummaries, summarizeFolder } from "./bundled";
import { chosenFolders, restoreFolders } from "./folder";

/** Every scenario row: bundled demos and `content/user`, chosen folders, presets, saved buildings. */
export async function listScenarios(storage: StoragePort): Promise<ScenarioSummary[]> {
  await restoreFolders(storage).catch(() => undefined);
  const bundled = bundledSummaries();
  const folders = chosenFolders().map((f) => summarizeFolder(f, "folder"));
  const saved = (await listPlayable(storage))
    .filter((b) => b.source === "saved")
    .map((b) =>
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
  const rank = (s: ScenarioSummary): number =>
    ({ demo: 0, user: 1, folder: 2, preset: 3, saved: 4 })[s.source];
  return [...bundled, ...folders, ...saved].sort((a, b) => rank(a) - rank(b));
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
  const [rows, setRows] = useState<readonly ScenarioSummary[]>(bundledSummaries());
  useEffect(() => {
    void listScenarios(storage).then(setRows);
  }, [storage, version]);
  return rows;
}
