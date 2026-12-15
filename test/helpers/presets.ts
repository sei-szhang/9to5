import { readFileSync } from "node:fs";
import { parseBuilding, type BuildingSpec } from "../../src/core";

/** Loads a bundled preset building (SCR-014) from `presets/`. */
export function loadPreset(id: string): BuildingSpec {
  const raw: unknown = JSON.parse(
    readFileSync(new URL(`../../presets/${id}.building.json`, import.meta.url), "utf8"),
  );
  const parsed = parseBuilding(raw);
  if (!parsed.ok) throw new Error(`Preset ${id} is invalid: ${parsed.error.message}`);
  return parsed.value;
}
