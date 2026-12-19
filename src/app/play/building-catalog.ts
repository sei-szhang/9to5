import catalogJson from "../../../content/presets/catalog.json";
import { parseBuilding, type BuildingSpec, type StoragePort } from "../../core";

/** A bundled preset building (SCR-014), as listed in `presets/catalog.json`. */
export interface PresetEntry {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly file: string;
  readonly floors: number;
}

/** One row of the Play lobby: a bundled preset or a saved building (from a floorplan spec). */
export interface PlayableBuilding {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly floors: number;
  readonly source: "preset" | "saved";
}

/** Raw preset documents keyed by file name, embedded in the single HTML file. */
const PRESET_FILES = import.meta.glob<unknown>("../../../content/presets/*.building.json", {
  eager: true,
  import: "default",
});

/** The bundled presets in catalog order. */
export const PRESETS: readonly PresetEntry[] = catalogJson;

/** Loads a bundled preset; rejects if it is missing or fails validation. */
export function loadPreset(id: string): BuildingSpec {
  const entry = PRESETS.find((p) => p.id === id);
  if (!entry) throw new Error(`There is no preset called "${id}".`);
  const raw = Object.entries(PRESET_FILES).find(([path]) => path.endsWith(`/${entry.file}`))?.[1];
  if (raw === undefined) throw new Error(`The preset file ${entry.file} is missing.`);
  const parsed = parseBuilding(raw);
  if (!parsed.ok) throw new Error(`The preset "${entry.name}" is invalid: ${parsed.error.message}`);
  return parsed.value;
}

/** Lists presets first, then buildings saved in browser storage. */
export async function listPlayable(storage: StoragePort): Promise<PlayableBuilding[]> {
  const saved = await storage.listBuildings().catch(() => []);
  return [
    ...PRESETS.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      floors: p.floors,
      source: "preset" as const,
    })),
    ...saved.map((s) => ({
      id: s.id,
      name: s.name,
      description: `Last modified ${formatModified(s.updatedAt)}`,
      floors: s.floorCount,
      source: "saved" as const,
    })),
  ];
}

/** "Dec 16, 2026, 10:42 AM" in the player's locale and time zone (issue #36). */
export function formatModified(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/** Loads a building by id, from the presets or from storage. */
export async function loadPlayable(storage: StoragePort, id: string): Promise<BuildingSpec> {
  return PRESETS.some((p) => p.id === id) ? loadPreset(id) : storage.loadBuilding(id);
}
