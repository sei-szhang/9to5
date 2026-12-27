import { readFileSync } from "node:fs";
import { parseBuilding, type BuildingSpec } from "../../src/core";
import { presetPath } from "../../tools/make-presets.mjs";

/**
 * Loads a bundled preset building (SCR-014) from `content/tutorial/` (the two single-floor test buildings are in `fixtures/buildings/`). Behavior tests use plan coordinates,
 * so the world scale is pinned to 1 unless `worldScale` is passed (`"derived"` keeps SCR-021's).
 */
export function loadPreset(id: string, worldScale: number | "derived" = 1): BuildingSpec {
  const raw: unknown = JSON.parse(
    readFileSync(new URL(`../../${presetPath(id)}`, import.meta.url), "utf8"),
  );
  const parsed = parseBuilding(raw);
  if (!parsed.ok) throw new Error(`Preset ${id} is invalid: ${parsed.error.message}`);
  return worldScale === "derived" ? parsed.value : { ...parsed.value, worldScale };
}
