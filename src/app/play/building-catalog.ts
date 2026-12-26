import type { BuildingSpec, StoragePort } from "../../core";

/** Loads a saved building by id. */
export async function loadPlayable(storage: StoragePort, id: string): Promise<BuildingSpec> {
  return storage.loadBuilding(id);
}
