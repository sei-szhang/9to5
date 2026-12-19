/** Preset definition (fixture or generated `loop-N` floors and an optional spawn). */
export interface PresetDef {
  readonly id: string;
  /** Folder under `content/preset/`; absent for fixture-only buildings. */
  readonly folder?: string;
  /** A test building in `fixtures/buildings/`, not a scenario. */
  readonly fixture?: boolean;
  readonly name: string;
  readonly description: string;
  readonly floors: readonly string[];
  readonly spawnNearDoor?: string;
  readonly spawn?: { readonly floorId: string; readonly position: readonly [number, number] };
}
/** The bundled presets. */
export const PRESETS: readonly PresetDef[];
/** Builds one preset `BuildingSpec` as plain JSON. */
export function buildPreset(def: PresetDef): unknown;
/** Repository-relative path of a preset's building file. */
export function presetPath(id: string): string;
/** Every generated file, as repository-relative path → text. */
export function buildAll(): Record<string, string>;
