import type { BuildingSpec, StoragePort } from "../../core";
import { FLOORPLAN_PROFILE_ID } from "../../plan";

/** Key of a saved spec's JSON text in the storage blob store (D-081). */
const key = (buildingId: string): string => `floorplan-spec:${buildingId}`;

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

/** Saved buildings made from a floorplan spec, newest first. */
export async function listSavedSpecs(
  storage: StoragePort,
): Promise<{ readonly id: string; readonly name: string; readonly updatedAt: string }[]> {
  const all = await storage.listBuildings();
  const specs = await Promise.all(
    all.map(async (b) =>
      (await storage.loadBuilding(b.id)).profileId === FLOORPLAN_PROFILE_ID ? b : undefined,
    ),
  );
  return specs
    .filter((b) => b !== undefined)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
