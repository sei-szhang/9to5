/** Preset definition (fixture floors and an optional spawn door). */
export interface PresetDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly floors: readonly string[];
  readonly spawnNearDoor?: string;
}
/** The bundled presets. */
export const PRESETS: readonly PresetDef[];
/** Builds one preset `BuildingSpec` as plain JSON. */
export function buildPreset(def: PresetDef): unknown;
/** The catalog file and every preset, as file name → text. */
export function buildAll(): Record<string, string>;
