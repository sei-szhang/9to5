import type { BuildingSpec, StoragePort } from "../../core";

/** Key of a saved spec's JSON text in the storage blob store (D-081). */
const key = (buildingId: string): string => `blueprint-spec:${buildingId}`;

/** Saves the compiled building (it appears in Play) and the spec text it came from. */
export async function saveSpec(
  storage: StoragePort,
  spec: BuildingSpec,
  text: string,
): Promise<void> {
  await storage.putImage(key(spec.id), new Blob([text], { type: "application/json" }));
  await storage.saveBuilding(spec);
}

/** The saved spec text of a building, or undefined when it was not made from a spec. */
export async function loadSpecText(
  storage: StoragePort,
  buildingId: string,
): Promise<string | undefined> {
  const text = await (await storage.getImage(key(buildingId)))?.text();
  return text === "" ? undefined : text;
}

/**
 * Deletes a saved spec and its building (it leaves Play). The blob store has no delete, so the
 * spec text is blanked.
 */
export async function deleteSpec(storage: StoragePort, buildingId: string): Promise<void> {
  await storage.putImage(key(buildingId), new Blob([], { type: "application/json" }));
  await storage.deleteBuilding(buildingId);
}
