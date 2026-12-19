import type { StoragePort } from "../../core";
import type { ScenarioSummary } from "./analyze";
import { deleteLiveFolder, hideScenario, userFolderPath } from "./live";

/** Deletes a scenario: a saved building from the browser, a user folder through the server. */
export async function removeScenario(
  storage: StoragePort,
  row: ScenarioSummary,
): Promise<string | undefined> {
  if (row.source === "saved") {
    await storage.deleteBuilding(row.id);
    return undefined;
  }
  if (row.source !== "user") return undefined;
  if (await deleteLiveFolder(row.id)) return `Deleted ${row.name}.`;
  await hideScenario(storage, row.id);
  return `${row.name} is hidden in this browser. Its files stay in ${userFolderPath()}; delete the folder there to remove it for good.`;
}
