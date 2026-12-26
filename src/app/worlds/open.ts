import { compileBlueprint, formatProblem, validateBlueprint } from "../../plan";
import type { BuildingSpec } from "../../core";
import {
  dirOf,
  formatWorldProblem,
  isPackageFile,
  loadPackage,
  packageName,
  readPackage,
  type World,
  type WorldPackage,
} from "../../workweek";
import type { WorldFolder } from "./bundled";
import { songClips } from "./song-clips";
import { jsonSizeProblems } from "./limits";

/** What a world folder opens as: a full world, a lone blueprint, or problems. */
export type OpenedFolder =
  | {
      readonly kind: "world";
      readonly world: World;
      /** GLBs by path relative to the furnishing bank (as the bank's `assetPath` names them). */
      readonly assets: ReadonlyMap<string, Uint8Array>;
    }
  | { readonly kind: "building"; readonly spec: BuildingSpec }
  | { readonly kind: "failed"; readonly message: string };

/** The `.world` file of a folder: `<folder>.world`, else the only `.world` at its top. */
export function packageFileOf(folder: WorldFolder): string | undefined {
  const own = packageName(folder.id);
  if (folder.files.has(own)) return own;
  return [...folder.files.keys()].find(isPackageFile);
}

const packages = new WeakMap<WorldFolder, { readonly pkg: WorldPackage | undefined }>();

/** The folder's parsed package, when it has a valid one. Read and checked once per folder. */
export function packageOf(folder: WorldFolder): WorldPackage | undefined {
  let known = packages.get(folder);
  if (!known) {
    known = { pkg: readPackageOf(folder) };
    packages.set(folder, known);
  }
  return known.pkg;
}

function readPackageOf(folder: WorldFolder): WorldPackage | undefined {
  const file = packageFileOf(folder);
  return file === undefined
    ? undefined
    : readPackage(file, folder.files.get(file), (n) => folder.files.get(n)).pkg;
}

/**
 * Loads and validates a world folder through its `.world` package (SCR-050). A package with
 * scenarios loads the scenario `scenarioId` (else the first); one without is a blueprint alone,
 * which stays playable.
 */
export function openFolder(
  folder: WorldFolder,
  stamp: { readonly now: string; readonly appVersion: string },
  /** For Play: build and check only the start floor now (SCR-040). */
  lazyFloors = false,
  scenarioId?: string,
  characterId?: string,
): OpenedFolder {
  const { files } = folder;
  const file = packageFileOf(folder);
  if (file === undefined) {
    return { kind: "failed", message: `This folder has no ${packageName(folder.id)} file.` };
  }
  const tooLarge = jsonSizeProblems(files, folder.raw);
  if (tooLarge.length > 0) {
    return {
      kind: "failed",
      message: `This world has problems: ${tooLarge.map(formatWorldProblem).join(" ")}`,
    };
  }
  const read = readPackage(file, files.get(file), (n) => files.get(n));
  if (!read.pkg) {
    return {
      kind: "failed",
      message: `${file} has problems: ${read.problems.map(formatWorldProblem).join(" ")}`,
    };
  }
  const pkg = read.pkg;
  if (pkg.scenarios.length > 0 && pkg.library) {
    const load = loadPackage(
      (name) => {
        const doc = files.get(name);
        return doc === undefined ? undefined : structuredClone(doc);
      },
      file,
      {
        asset: (path) => folder.assets.get(path),
        laterAsset: (path) => folder.songs?.has(path) === true,
        ...stamp,
        lazyFloors,
        ...(scenarioId !== undefined ? { scenarioId } : {}),
        ...(characterId !== undefined ? { characterId } : {}),
      },
    );
    if (!load.world) {
      return {
        kind: "failed",
        message: `This world has problems: ${load.problems.map(formatWorldProblem).join(" ")}`,
      };
    }
    const bankDir = dirOf(pkg.library.furnishingBank);
    const assets = new Map(
      [...folder.assets]
        // The renderer parses these as models; picture files are read with the world.
        .filter(([k]) => k.startsWith(bankDir) && /\.glb$/i.test(k))
        .map(([k, v]) => [k.slice(bankDir.length), v] as const),
    );
    const songs = songClips(folder, load.world);
    const world = songs ? { ...load.world, songs } : load.world;
    return { kind: "world", world, assets };
  }
  const planDoc = files.get(pkg.blueprint);
  if (planDoc === undefined) {
    return { kind: "failed", message: `The blueprint ${pkg.blueprint} is missing.` };
  }
  const check = validateBlueprint(structuredClone(planDoc));
  if (!check.plan || !check.playable) {
    return {
      kind: "failed",
      message: `The floor plan has problems: ${check.problems
        .filter((p) => p.severity === "error")
        .map(formatProblem)
        .join(" ")}`,
    };
  }
  return { kind: "building", spec: compileBlueprint(check.plan, stamp) };
}
