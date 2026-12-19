import type { BuildingSpec, StoragePort } from "../../core";

/** One saved building of the Play lobby: a floor plan spec saved in this browser. */
export interface PlayableBuilding {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly floors: number;
}

/** Lists the buildings saved in browser storage. (Presets are scenario folders now, SCR-042.) */
export async function listPlayable(storage: StoragePort): Promise<PlayableBuilding[]> {
  const saved = await storage.listBuildings().catch(() => []);
  return saved.map((s) => ({
    id: s.id,
    name: s.name,
    description: `Last modified ${formatModified(s.updatedAt)}`,
    floors: s.floorCount,
  }));
}

/** "Dec 16, 2026, 10:42 AM" in the player's locale and time zone (issue #36). */
export function formatModified(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/** Loads a saved building by id. */
export async function loadPlayable(storage: StoragePort, id: string): Promise<BuildingSpec> {
  return storage.loadBuilding(id);
}
