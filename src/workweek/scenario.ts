import { compileFloorPlan, formatProblem, validateFloorPlan, type FloorPlan } from "../plan";
import { checkScenario, indexPlan } from "./check";
import { resolveLayout } from "./furnish";
import { glbJson, glbVariants } from "./glb";
import { loadScenarioFiles, type FileReader } from "./load";
import type { ScenarioFiles, ScenarioProblem } from "./types";
import { buildScenarioWorld, type ScenarioWorld } from "./world";

/** Surface colors of one floor's rooms (docs/workweek/content-formats.md, "Building finishes"). */
export interface Finishes {
  readonly defaultFloor: string | undefined;
  readonly defaultWall: string | undefined;
  /** By `floorId/spaceId`. */
  readonly rooms: ReadonlyMap<string, { readonly floor?: string; readonly wall?: string }>;
}

/** A loaded, validated Work Week scenario. */
export interface Scenario {
  readonly files: ScenarioFiles;
  readonly plan: FloorPlan;
  readonly world: ScenarioWorld;
  readonly finishes: Finishes;
}

/** Result of {@link loadScenario}. */
export interface ScenarioLoad {
  /** Present when there are no problems. */
  readonly scenario: Scenario | undefined;
  readonly problems: readonly ScenarioProblem[];
}

/** Room colors: the room preset's field, then the default preset's, then the renderer's. */
export function resolveFinishes(files: ScenarioFiles): Finishes {
  const presets = new Map((files.decorationBank?.presets ?? []).map((p) => [p.id, p]));
  const fin = files.finishes;
  const def = fin?.defaultPresetId !== undefined ? presets.get(fin.defaultPresetId) : undefined;
  const rooms = new Map<string, { floor?: string; wall?: string }>();
  for (const o of fin?.roomOverrides ?? []) {
    const p = o.presetId !== undefined ? presets.get(o.presetId) : undefined;
    if (!p) continue;
    rooms.set(`${o.floorId}/${o.spaceId}`, {
      ...(p.floorColor !== undefined ? { floor: p.floorColor } : {}),
      ...(p.wallColor !== undefined ? { wall: p.wallColor } : {}),
    });
  }
  return { defaultFloor: def?.floorColor, defaultWall: def?.wallColor, rooms };
}

/**
 * Loads a Work Week setup and everything it references, validates the floor plan, the schemas,
 * the cross-file rules and the world (footprints, approaches, reachability), and returns the
 * playable scenario or every problem found.
 */
export function loadScenario(
  reader: FileReader,
  setupName: string,
  options: {
    readonly finishes?: string;
    /** Reads a bundled asset (a GLB) by its path relative to the furnishing bank. */
    readonly asset: (path: string) => Uint8Array | undefined;
    readonly now: string;
    readonly appVersion: string;
    /** Check the world only on the start computers' floors; other floors on their first visit. */
    readonly lazyFloors?: boolean;
  },
): ScenarioLoad {
  const loaded = loadScenarioFiles(reader, setupName, options.finishes);
  const check = loaded.floorplan === undefined ? undefined : validateFloorPlan(loaded.floorplan);
  const planFile = loaded.files?.setup.files.floorplan ?? "floorplan";
  const planProblems: ScenarioProblem[] = (check?.problems ?? [])
    .filter((p) => p.severity === "error")
    .map((p) => ({ file: planFile, id: p.ids[0], message: formatProblem(p) }));
  const problems = [...loaded.problems, ...planProblems];
  const files = loaded.files;
  const plan = check?.plan;
  if (!files || !plan || problems.length > 0) return { scenario: undefined, problems };
  problems.push(...checkScenario(files, indexPlan(plan)), ...checkAssets(files, options.asset));
  if (problems.length > 0) return { scenario: undefined, problems };
  const layout = resolveLayout(files, plan);
  problems.push(...layout.problems);
  const base = compileFloorPlan(plan, { now: options.now, appVersion: options.appVersion });
  const world = buildScenarioWorld(base, plan, files, layout.furnishings, options.lazyFloors);
  problems.push(...world.problems);
  if (problems.length > 0) return { scenario: undefined, problems };
  return { scenario: { files, plan, world, finishes: resolveFinishes(files) }, problems };
}

/** Every GLB must resolve, and every palette must be one of its asset's variants. */
function checkAssets(
  files: ScenarioFiles,
  asset: (path: string) => Uint8Array | undefined,
): ScenarioProblem[] {
  const out: ScenarioProblem[] = [];
  const variants = new Map<string, readonly string[]>();
  for (const d of files.furnishingBank.definitions) {
    if (d.assetPath === undefined) continue;
    const bytes = asset(d.assetPath);
    if (!bytes || glbJson(bytes) === undefined) {
      out.push({
        file: files.setup.files.furnishingBank,
        id: d.id,
        message: `The asset "${d.assetPath}" is missing or not a GLB.`,
      });
    } else variants.set(d.id, glbVariants(bytes));
  }
  for (const p of files.furnishingLayout.placements) {
    const names = variants.get(p.furnishingId);
    if (p.paletteId !== undefined && names && !names.includes(p.paletteId)) {
      out.push({
        file: files.setup.files.furnishingLayout,
        id: p.id,
        message: `Unknown palette "${p.paletteId}".`,
      });
    }
  }
  return out;
}

/** One problem as a line: "file (id): message". */
export function formatScenarioProblem(p: ScenarioProblem): string {
  return `${p.file}${p.id !== undefined ? ` (${p.id})` : ""}: ${p.message}`;
}
