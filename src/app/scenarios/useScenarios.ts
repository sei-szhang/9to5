import { useEffect, useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import { listPlayable } from "../play/building-catalog";
import { summarizeScenario, type ScenarioSummary } from "./analyze";
import { bundledFolders, summarizeFolder, type ScenarioFolder } from "./bundled";
import { browserFolders, loadBrowserFolders } from "./browser";
import { hiddenIds, liveFolder, liveFolders, refreshLive, serverAnswered } from "./live";

/**
 * Every scenario folder: the ones built into this file, then the ones kept in this browser, then
 * the live ones read through the local server. When the server has answered, it is the authority
 * on `content/user/`: a user folder it does not list is gone from disk and is not shown.
 */
export function allFolders(): ScenarioFolder[] {
  const byId = new Map(
    bundledFolders()
      .filter((f) => !serverAnswered() || !f.id.startsWith("user/"))
      .map((f) => [f.id, f] as const),
  );
  for (const f of browserFolders()) byId.set(f.id, f);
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
  await loadBrowserFolders(storage);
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
  const [synced, setSynced] = useState(0);
  // Ask the local server once when a list opens, so folders added on disk show up without a click.
  // A page opened from disk has no server of its own, so it waits for the Refresh button instead.
  useEffect(() => {
    if (!location.protocol.startsWith("http")) return;
    void refreshLive().then(() => {
      setSynced(1);
    });
  }, []);
  useEffect(() => {
    void listScenarios(storage).then(setRows);
  }, [storage, version, synced]);
  return rows;
}
