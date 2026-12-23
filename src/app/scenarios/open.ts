import { compileBlueprint, formatProblem, validateBlueprint } from "../../plan";
import type { BuildingSpec } from "../../core";
import {
  dirOf,
  formatScenarioProblem,
  isPackageFile,
  loadPackage,
  packageName,
  readPackage,
  type Scenario,
  type ScenarioPackage,
} from "../../workweek";
import type { ScenarioFolder } from "./bundled";
import { songClips } from "./song-clips";
import { jsonSizeProblems } from "./limits";

/** What a scenario folder opens as: a full scenario, a lone blueprint, or problems. */
export type OpenedFolder =
  | {
      readonly kind: "scenario";
      readonly scenario: Scenario;
      /** GLBs by path relative to the furnishing bank (as the bank's `assetPath` names them). */
      readonly assets: ReadonlyMap<string, Uint8Array>;
    }
  | { readonly kind: "building"; readonly spec: BuildingSpec }
  | { readonly kind: "failed"; readonly message: string };

/** The `.scnr` file of a folder: `<folder>.scnr`, else the only `.scnr` at its top. */
export function packageFileOf(folder: ScenarioFolder): string | undefined {
  const own = packageName(folder.id);
  if (folder.files.has(own)) return own;
  return [...folder.files.keys()].find(isPackageFile);
}

const packages = new WeakMap<ScenarioFolder, { readonly pkg: ScenarioPackage | undefined }>();

/** The folder's parsed package, when it has a valid one. Read and checked once per folder. */
export function packageOf(folder: ScenarioFolder): ScenarioPackage | undefined {
  let known = packages.get(folder);
  if (!known) {
    known = { pkg: readPackageOf(folder) };
    packages.set(folder, known);
  }
  return known.pkg;
}

function readPackageOf(folder: ScenarioFolder): ScenarioPackage | undefined {
  const file = packageFileOf(folder);
  return file === undefined
    ? undefined
    : readPackage(file, folder.files.get(file), (n) => folder.files.get(n)).pkg;
}

/**
 * Loads and validates a scenario folder through its `.scnr` package (SCR-050). A package with
 * variants loads the variant `variantId` (else the first); one without is a blueprint alone,
 * which stays playable.
 */
export function openFolder(
  folder: ScenarioFolder,
  stamp: { readonly now: string; readonly appVersion: string },
  /** For Play: build and check only the start floor now (SCR-040). */
  lazyFloors = false,
  variantId?: string,
  avatarId?: string,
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
      message: `This scenario has problems: ${tooLarge.map(formatScenarioProblem).join(" ")}`,
    };
  }
  const read = readPackage(file, files.get(file), (n) => files.get(n));
  if (!read.pkg) {
    return {
      kind: "failed",
      message: `${file} has problems: ${read.problems.map(formatScenarioProblem).join(" ")}`,
    };
  }
  const pkg = read.pkg;
  if (pkg.variants.length > 0 && pkg.library) {
    const load = loadPackage(
      (name) => {
        const doc = files.get(name);
        return doc === undefined ? undefined : structuredClone(doc);
      },
      file,
      {
        asset: (path) => folder.assets.get(path),
        ...stamp,
        lazyFloors,
        ...(variantId !== undefined ? { variantId } : {}),
        ...(avatarId !== undefined ? { avatarId } : {}),
      },
    );
    if (!load.scenario) {
      return {
        kind: "failed",
        message: `This scenario has problems: ${load.problems.map(formatScenarioProblem).join(" ")}`,
      };
    }
    const bankDir = dirOf(pkg.library.furnishingBank);
    const assets = new Map(
      [...folder.assets]
        // The renderer parses these as models; picture files are read with the scenario.
        .filter(([k]) => k.startsWith(bankDir) && /\.glb$/i.test(k))
        .map(([k, v]) => [k.slice(bankDir.length), v] as const),
    );
    const songs = songClips(folder, load.scenario);
    const scenario = songs ? { ...load.scenario, songs } : load.scenario;
    return { kind: "scenario", scenario, assets };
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
