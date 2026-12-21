import { z } from "zod";
import { FACES, HEIGHTS, SIZES } from "../core";
import type { ScenarioPaths, ScenarioProblem } from "./types";

/**
 * The `.scnr` scenario package (SCR-050, docs/scenario-folders.md): a JSON file named after its
 * folder (`full-scenario-test/full-scenario-test.scnr`) that says who made the scenario, lists
 * every file it is made of, and holds its variants. Like a C# `.csproj`, it is the one file that
 * ties the folder together: the floor spec sits next to it, banks in `lib/`, configs in `cfg/`.
 */
export const PACKAGE_FORMAT = "9to5-scenario";
/** The package version this build reads. */
export const PACKAGE_VERSION = 2;
/** File extension of a scenario package. */
export const PACKAGE_EXT = ".scnr";

/** A path inside the scenario folder: lower-case segments, `/` between them, ending in `.json`. */
const PATH = /^(?:[a-z0-9][a-z0-9_-]*\/)*[a-z0-9][a-z0-9._-]*\.json$/;
const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2})?)?$/;

const path = z.string().regex(PATH, "must be a path such as lib/people-bank.json (no ../)");
const text = z.string();
const date = z.string().regex(DATE, "must be a date such as 2026-12-21");

const library = z.strictObject({
  furnishingBank: path,
  decorationBank: path.optional(),
  peopleBank: path,
  dialogueBank: path,
  triviaBank: path,
  taskBank: path,
  scheduleBank: path,
  puzzleBanks: z.array(z.strictObject({ gameType: z.string().min(1), file: path })).default([]),
});

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "must be a color such as #C46A39");

/** Person attributes (SCR-052). Every field is optional; a missing one takes the default figure's. */
export const personLookSchema = z.strictObject({
  height: z.enum(HEIGHTS).optional(),
  size: z.enum(SIZES).optional(),
  skinColor: color.optional(),
  /** The color of the clothes ("body color"). */
  clothingColor: color.optional(),
  hair: z.boolean().optional(),
  hairColor: color.optional(),
  face: z.enum(FACES).optional(),
});

const player = z.strictObject({
  name: z.string().min(1).max(60),
  title: z.string().max(80).default(""),
  startRoom: z.strictObject({ floorId: z.string().min(1), spaceId: z.string().min(1) }).optional(),
  /** Looks: height, size, skin, clothing, hair, hair color and face (SCR-052). */
  person: personLookSchema.default({}),
});

const config = z.strictObject({
  setup: path,
  furnishingLayout: path,
  playerSchedule: path,
  rules: path,
  finishes: path.optional(),
});

const variant = z.strictObject({
  id: z.string().regex(ID, "must be lower-case words with dashes"),
  player,
  config,
});

/** The zod schema of a `.scnr` file, version 2. */
export const packageSchema = z.strictObject({
  format: z.literal(PACKAGE_FORMAT),
  version: z.literal(PACKAGE_VERSION),
  name: z.string().trim().min(1),
  description: text.optional(),
  author: text.optional(),
  source: text.optional(),
  created: date.optional(),
  modified: date.optional(),
  floorSpec: path,
  library: library.optional(),
  variants: z.array(variant).default([]),
});

/** A parsed `.scnr` file. */
export type ScenarioPackage = z.infer<typeof packageSchema>;
/** One variant: a player identity and the configs it plays with. */
export type ScenarioVariant = z.infer<typeof variant>;
/** Who the player is in a variant. */
export type PlayerIdentity = z.infer<typeof player>;

/** Result of {@link readPackage}. */
export interface PackageResult {
  readonly pkg: ScenarioPackage | undefined;
  readonly problems: readonly ScenarioProblem[];
}

/** The package file name of a folder: `<folder>.scnr`. */
export function packageName(folder: string): string {
  return `${folder.slice(folder.lastIndexOf("/") + 1)}${PACKAGE_EXT}`;
}

/** True for a package file name (at the top of a folder). */
export function isPackageFile(name: string): boolean {
  return !name.includes("/") && name.endsWith(PACKAGE_EXT);
}

/**
 * Parses and checks a `.scnr` document: the schema, unique variant ids, and that a package with
 * variants has a library (and the reverse).
 */
export function readPackage(file: string, doc: unknown): PackageResult {
  const parsed = packageSchema.safeParse(doc);
  if (!parsed.success) {
    return {
      pkg: undefined,
      problems: parsed.error.issues.slice(0, 8).map((i) => ({
        file,
        id: undefined,
        message: `${i.path.length > 0 ? `${i.path.map(String).join(".")}: ` : ""}${i.message}`,
      })),
    };
  }
  const pkg = parsed.data;
  const problems: ScenarioProblem[] = [];
  const seen = new Set<string>();
  for (const v of pkg.variants) {
    if (seen.has(v.id)) problems.push({ file, id: v.id, message: "Duplicate variant id." });
    seen.add(v.id);
  }
  if (pkg.variants.length > 0 && !pkg.library) {
    problems.push({ file, id: undefined, message: "Variants need a library of banks." });
  }
  if (pkg.library && pkg.variants.length === 0) {
    problems.push({ file, id: undefined, message: "A library needs at least one variant." });
  }
  return { pkg: problems.length === 0 ? pkg : undefined, problems };
}

/** The variant with `id`, else the first one; undefined for a floor-spec-only package. */
export function pickVariant(pkg: ScenarioPackage, id?: string): ScenarioVariant | undefined {
  return pkg.variants.find((v) => v.id === id) ?? pkg.variants[0];
}

/** Every file a package names (floor spec, library, every variant's configs), without repeats. */
export function packageFiles(pkg: ScenarioPackage): string[] {
  const out = new Set<string>([pkg.floorSpec]);
  if (pkg.library) {
    const { puzzleBanks, ...banks } = pkg.library;
    for (const p of Object.values(banks)) if (p !== undefined) out.add(p);
    for (const p of puzzleBanks) out.add(p.file);
  }
  for (const v of pkg.variants)
    for (const p of Object.values(v.config)) if (p !== undefined) out.add(p);
  return [...out];
}

/** The file paths one variant loads with, for {@link loadScenarioFiles}. */
export interface LoadManifest {
  readonly paths: ScenarioPaths;
  readonly puzzleBanks: readonly { readonly gameType: string; readonly file: string }[];
}

/** The manifest of a package's variant (the package must have a library). */
export function manifestOf(pkg: ScenarioPackage, v: ScenarioVariant): LoadManifest | undefined {
  const lib = pkg.library;
  if (!lib) return undefined;
  const paths: ScenarioPaths = {
    setup: v.config.setup,
    floorplan: pkg.floorSpec,
    furnishingBank: lib.furnishingBank,
    furnishingLayout: v.config.furnishingLayout,
    peopleBank: lib.peopleBank,
    dialogueBank: lib.dialogueBank,
    triviaBank: lib.triviaBank,
    taskBank: lib.taskBank,
    scheduleBank: lib.scheduleBank,
    playerSchedule: v.config.playerSchedule,
    rules: v.config.rules,
    ...(v.config.finishes !== undefined ? { finishes: v.config.finishes } : {}),
    ...(lib.decorationBank !== undefined ? { decorationBank: lib.decorationBank } : {}),
  };
  return { paths, puzzleBanks: lib.puzzleBanks };
}

/** The folder part of a path (`lib/furnishing-bank.json` → `lib/`; top level → ""). */
export function dirOf(path: string): string {
  return path.slice(0, path.lastIndexOf("/") + 1);
}
