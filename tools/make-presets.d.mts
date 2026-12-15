/** Preset definition (fixture or generated `loop-N` floors and an optional spawn). */
export interface PresetDef {
  readonly id: string;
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
/** The catalog file and every preset, as file name → text. */
export function buildAll(): Record<string, string>;
