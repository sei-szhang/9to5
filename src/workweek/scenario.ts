import { compileBlueprint, formatProblem, validateBlueprint, type Blueprint } from "../plan";
import { checkScenario, indexPlan } from "./check";
import { resolveLayout } from "./furnish";
import { glbJson, glbVariants } from "./glb";
import { loadScenarioFiles, type FileReader } from "./load";
import {
  dirOf,
  manifestOf,
  pickVariant,
  readPackage,
  type LoadManifest,
  type PlayerIdentity,
} from "./package";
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
  readonly plan: Blueprint;
  readonly world: ScenarioWorld;
  readonly finishes: Finishes;
  /** The variant played (SCR-050): its id and the player's identity. */
  readonly variant?: { readonly id: string; readonly player: PlayerIdentity };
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

/** Options of {@link loadScenario}. */
export interface LoadOptions {
  /** Reads a bundled asset (a GLB) by its path relative to the furnishing bank. */
  readonly asset: (path: string) => Uint8Array | undefined;
  readonly now: string;
  readonly appVersion: string;
  /** Check the world only on the start computers' floors; other floors on their first visit. */
  readonly lazyFloors?: boolean;
  /** The variant played; its start room limits the start computers. */
  readonly variant?: { readonly id: string; readonly player: PlayerIdentity };
}

/**
 * Loads a variant's files (named by `manifest`), validates the floor plan, the schemas, the
 * cross-file rules and the world (footprints, approaches, reachability), and returns the playable
 * scenario or every problem found.
 */
export function loadScenario(
  reader: FileReader,
  manifest: LoadManifest,
  options: LoadOptions,
): ScenarioLoad {
  const loaded = loadScenarioFiles(reader, manifest);
  const check = loaded.blueprint === undefined ? undefined : validateBlueprint(loaded.blueprint);
  const planFile = loaded.files?.setup.files.blueprint ?? "blueprint";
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
  const base = compileBlueprint(plan, { now: options.now, appVersion: options.appVersion });
  const world = buildScenarioWorld(base, plan, files, layout.furnishings, options.lazyFloors);
  problems.push(...world.problems, ...checkStartRoom(files, world, options.variant));
  if (problems.length > 0) return { scenario: undefined, problems };
  const variant = options.variant ? { variant: options.variant } : {};
  return {
    scenario: { files, plan, world, finishes: resolveFinishes(files), ...variant },
    problems,
  };
}

/** A variant's start room must hold a start computer (SCR-050). */
function checkStartRoom(
  files: ScenarioFiles,
  world: ScenarioWorld,
  variant: LoadOptions["variant"],
): ScenarioProblem[] {
  const room = variant?.player.startRoom;
  if (!variant || !room) return [];
  if (world.starts.some((s) => s.floorId === room.floorId && s.spaceId === room.spaceId)) return [];
  return [
    {
      file: files.setup.files.furnishingLayout,
      id: variant.id,
      message: `The start room "${room.floorId}/${room.spaceId}" has no start computer (canStart).`,
    },
  ];
}

/**
 * Loads a scenario folder through its `.scnr` package: reads the package, picks the variant
 * (`variantId`, else the first) and loads it. Assets are read by their path in the folder.
 * A package without variants is a blueprint only and gives a problem here (open it as a plan).
 */
export function loadPackage(
  reader: FileReader,
  packageFile: string,
  options: Omit<LoadOptions, "variant" | "asset"> & {
    readonly variantId?: string;
    /** Reads an asset by its path in the scenario folder (`lib/assets/chair.glb`). */
    readonly asset: (path: string) => Uint8Array | undefined;
  },
): ScenarioLoad {
  const read = readPackage(packageFile, reader(packageFile), reader);
  if (!read.pkg) return { scenario: undefined, problems: read.problems };
  const v = pickVariant(read.pkg, options.variantId);
  const manifest = v ? manifestOf(read.pkg, v) : undefined;
  if (!v || !manifest) {
    return {
      scenario: undefined,
      problems: [{ file: packageFile, id: undefined, message: "The package has no variants." }],
    };
  }
  const bankDir = dirOf(manifest.paths.furnishingBank);
  return loadScenario(reader, manifest, {
    ...options,
    asset: (p) => options.asset(bankDir + p),
    variant: { id: v.id, player: v.player },
  });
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
