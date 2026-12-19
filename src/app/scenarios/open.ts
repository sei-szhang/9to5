import { compileFloorPlan, formatProblem, validateFloorPlan } from "../../plan";
import { parseBuilding, type BuildingSpec } from "../../core";
import { formatScenarioProblem, loadScenario, type Scenario } from "../../workweek";
import { BUILDING_FILE, formatOf } from "./analyze";
import type { ScenarioFolder } from "./bundled";

/** What a scenario folder opens as: a full Work Week scenario, a lone building, or problems. */
export type OpenedFolder =
  | {
      readonly kind: "scenario";
      readonly scenario: Scenario;
      readonly assets: ReadonlyMap<string, Uint8Array>;
    }
  | { readonly kind: "building"; readonly spec: BuildingSpec }
  | { readonly kind: "failed"; readonly message: string };

/**
 * Loads and validates a scenario folder. With a `setup.json` it loads the whole Work Week scenario
 * (and its finishes file, found by format); without one, a floor plan alone stays playable.
 */
export function openFolder(
  folder: ScenarioFolder,
  stamp: { readonly now: string; readonly appVersion: string },
  /** For Play: build and check only the start floor now (SCR-040). */
  lazyFloors = false,
): OpenedFolder {
  const { files } = folder;
  if (formatOf(files.get("setup.json")) === "9to5-setup") {
    const finishes = [...files].find(([, d]) => formatOf(d) === "9to5-building-finishes")?.[0];
    const load = loadScenario(
      (name) => {
        const doc = files.get(name);
        return doc === undefined ? undefined : structuredClone(doc);
      },
      "setup.json",
      {
        ...(finishes !== undefined ? { finishes } : {}),
        asset: (path) => folder.assets.get(path),
        ...stamp,
        lazyFloors,
      },
    );
    if (load.scenario) return { kind: "scenario", scenario: load.scenario, assets: folder.assets };
    return {
      kind: "failed",
      message: `This scenario has problems: ${load.problems.map(formatScenarioProblem).join(" ")}`,
    };
  }
  const building = files.get(BUILDING_FILE);
  if (building !== undefined) {
    const parsed = parseBuilding(structuredClone(building));
    return parsed.ok
      ? { kind: "building", spec: parsed.value }
      : { kind: "failed", message: `The building file is invalid: ${parsed.error.message}` };
  }
  const planDoc = [...files.values()].find((d) => formatOf(d) === "9to5-floorplan");
  if (planDoc === undefined) {
    return {
      kind: "failed",
      message: "This folder has no floor plan, so there is nothing to walk.",
    };
  }
  const check = validateFloorPlan(structuredClone(planDoc));
  if (!check.plan || !check.playable) {
    return {
      kind: "failed",
      message: `The floor plan has problems: ${check.problems
        .filter((p) => p.severity === "error")
        .map(formatProblem)
        .join(" ")}`,
    };
  }
  return { kind: "building", spec: compileFloorPlan(check.plan, stamp) };
}
