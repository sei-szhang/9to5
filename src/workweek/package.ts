import { z } from "zod";
import { FACES, HEIGHTS, SIZES } from "../core";
import { objectiveDays, startValues, carryOver, DIFFICULTIES } from "./objective-schema";
import type { StartValues } from "./objective-schema";
import { SOCIAL_AXES, SOCIAL_MAX, SOCIAL_MIN } from "./social";
import type { ScenarioPaths, ScenarioProblem } from "./types";

/**
 * The `.scnr` scenario package (SCR-050, docs/scenario-folders.md): a JSON file named after its
 * folder (`full-scenario-test/full-scenario-test.scnr`) that says who made the scenario, lists
 * every file it is made of, and names its variants file. Like a C# `.csproj`, it is the one file
 * that ties the folder together: the blueprint sits in `bp/`, banks in `lib/`, the Manifest elements (and the
 * variants file) in `cfg/`.
 */
export const PACKAGE_FORMAT = "9to5-scenario";
/** The package version this build reads. */
export const PACKAGE_VERSION = 3;
/** Format id of the variants file (`cfg/variants.json`, SCR-061). */
export const VARIANTS_FORMAT = "9to5-variants";
/** The variants file version this build reads. */
export const VARIANTS_VERSION = 2;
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
  /** Pictures for walls and floors (`9to5-image-bank`, SCR-550). */
  imageBank: path.optional(),
  socialQuestionBank: path.optional(),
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

/** The range of a variant's `helpCooldownHours` (SCR-130). */
export const HELP_COOLDOWN_HOURS = { min: 1, max: 8, default: 2 } as const;

const startRoom = z.strictObject({ floorId: z.string().min(1), spaceId: z.string().min(1) });

/** How far one avatar adjustment can move a starting value. */
export const ADJUST_MAX = 30;
const adjust = z.number().int().min(-ADJUST_MAX).max(ADJUST_MAX);

/** An avatar's strengths and weaknesses: added to the variant's starting values (SCR-620). */
const adjustments = z.strictObject({
  reputation: adjust.optional(),
  social: z
    .strictObject({
      competence: adjust.optional(),
      warmth: adjust.optional(),
      assertiveness: adjust.optional(),
      conventionality: adjust.optional(),
    })
    .optional(),
});

/** Who the player is (SCR-620): a name, looks and optional strengths, separate from variants. */
const avatar = z.strictObject({
  id: z.string().regex(ID, "must be lower-case words with dashes"),
  name: z.string().min(1).max(60),
  /** Looks: height, size, skin, clothing, hair, hair color and face (SCR-052). */
  person: personLookSchema.default({}),
  adjust: adjustments
    .describe(
      "Strengths and weaknesses, added to a variant's starting values. Keep them small: never enough to meet a Monday goal before the day begins or to start below a Reputation floor.",
    )
    .optional(),
});

const config = z.strictObject({
  setup: path,
  furnishingLayout: path,
  playerSchedule: path,
  rules: path,
  finishes: path.optional(),
  /** Where pictures hang and lie (`9to5-picture-layout`, SCR-550). */
  pictures: path.optional(),
  /** Locked doors and closed floors (`9to5-access`, SCR-201). */
  access: path.optional(),
  /** The texts a finished week ends with (`9to5-endings`, SCR-572). */
  endings: path.optional(),
});

/** The text of the popup shown when a run starts (round 3b item 7). Every field is optional. */
const intro = z.strictObject({
  /** The scenario's background story: where and why. */
  background: z.string().min(1).max(900).optional(),
  /** What this level is (its setting and difficulty). */
  level: z.string().min(1).max(600).optional(),
  /** Who the player is in this variant. */
  role: z.string().min(1).max(600).optional(),
  /** What the player is trying to do. */
  goal: z.string().min(1).max(600).optional(),
});

const variant = z.strictObject({
  id: z.string().regex(ID, "must be lower-case words with dashes"),
  /** Task Help Request cooldown in in-game hours, 1 to 8 (difficulty); help is ready again every morning. */
  helpCooldownHours: z
    .number()
    .min(HELP_COOLDOWN_HOURS.min)
    .max(HELP_COOLDOWN_HOURS.max)
    .default(HELP_COOLDOWN_HOURS.default),
  /** The job title, and what the variant is called in lists. */
  title: z.string().max(80).default(""),
  startRoom: startRoom.optional(),
  /** The avatar used when none is chosen; else the first one. */
  avatar: z.string().regex(ID, "must be lower-case words with dashes").optional(),
  /** How hard the author rates this variant (SCR-530). */
  difficulty: z.enum(DIFFICULTIES).optional(),
  /** Values the run starts with, in place of the scenario's defaults (SCR-530). */
  start: startValues.optional(),
  /** What each day asks for; a day left out asks for nothing (SCR-530). */
  objectives: objectiveDays.optional(),
  /** A strong day lowers the next day's PP goal (SCR-530). */
  carryOver: carryOver.optional(),
  /** The start-of-run popup text. */
  intro: intro.optional(),
  config,
});

/** The zod schema of a variants file (`cfg/variants.json`), version 2. */
export const variantsSchema = z.strictObject({
  format: z.literal(VARIANTS_FORMAT),
  version: z.literal(VARIANTS_VERSION),
  id: z.string().regex(ID, "must be lower-case words with dashes").optional(),
  avatars: z
    .array(avatar)
    .min(1)
    .describe(
      "Who the player can be. Any avatar plays any variant, so write {player}, never a name, in the scenario's texts.",
    ),
  variants: z.array(variant).min(1),
});

/** A version 1 variant held its player (name, title, start room, looks) itself. */
const variantV1 = variant.omit({ title: true, startRoom: true, avatar: true }).extend({
  player: z.strictObject({
    name: z.string().min(1).max(60),
    title: z.string().max(80).default(""),
    startRoom: startRoom.optional(),
    person: personLookSchema.default({}),
  }),
});
const variantsV1Schema = z.strictObject({
  ...variantsSchema.omit({ avatars: true }).shape,
  version: z.literal(1),
  variants: z.array(variantV1).min(1),
});

/**
 * A version 1 file as version 2: each player becomes an avatar named after its variant (players
 * with the same name and looks become one), which stays that variant's default.
 */
function fromV1(old: z.infer<typeof variantsV1Schema>): z.infer<typeof variantsSchema> {
  const avatars = new Map<string, ScenarioAvatar>();
  const variants = old.variants.map(({ player, ...v }) => {
    const { name, title, person, startRoom: room } = player;
    const key = JSON.stringify([name, person]);
    const found = avatars.get(key) ?? { id: v.id, name, person };
    avatars.set(key, found);
    return { ...v, title, ...(room ? { startRoom: room } : {}), avatar: found.id };
  });
  return { ...old, version: VARIANTS_VERSION, avatars: [...avatars.values()], variants };
}

/** The zod schema of a `.scnr` file, version 3. */
export const packageSchema = z.strictObject({
  format: z.literal(PACKAGE_FORMAT),
  version: z.literal(PACKAGE_VERSION),
  name: z.string().trim().min(1),
  description: text.optional(),
  author: text.optional(),
  source: text.optional(),
  created: date.optional(),
  modified: date.optional(),
  /** Which list a built-in scenario is in (SCR-510); without it, the test list. */
  collection: z
    .enum(["premade", "test"])
    .describe(
      "Which list a built-in scenario is in: premade is made to be played; without it, test.",
    )
    .optional(),
  blueprint: path,
  library: library.optional(),
  /** Path of the variants file (`cfg/variants.json`); needed with a library. */
  variants: path.optional(),
});

/** A parsed `.scnr` file, as stored (the variants are only named). */
export type PackageFile = z.infer<typeof packageSchema>;
/** A package with its variants file read: `variants` holds the variants themselves. */
export interface ScenarioPackage extends Omit<PackageFile, "variants"> {
  /** Path of the variants file, when the package names one. */
  readonly variantsFile: string | undefined;
  readonly avatars: readonly ScenarioAvatar[];
  readonly variants: readonly ScenarioVariant[];
}
/** One avatar: who the player is. */
export type ScenarioAvatar = z.infer<typeof avatar>;
/** An avatar's strengths and weaknesses. */
export type AvatarAdjust = z.infer<typeof adjustments>;
/** One variant: what a run is like and the Manifest elements it plays with. */
export type ScenarioVariant = z.infer<typeof variant>;
/** The start-of-run popup text of a variant. */
export type VariantIntro = z.infer<typeof intro>;
/** Who the player is in a run: the avatar with the variant's job title and start room. */
export interface PlayerIdentity {
  readonly name: string;
  readonly title: string;
  readonly startRoom?: z.infer<typeof startRoom> | undefined;
  readonly person: ScenarioAvatar["person"];
}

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

/** Reads a file of the scenario folder by its path: the parsed JSON, or undefined when missing. */
export type PathReader = (path: string) => unknown;

/** Parses and checks a variants document; the variants, or the problems. */
export function readVariants(
  file: string,
  doc: unknown,
): {
  readonly avatars: readonly ScenarioAvatar[];
  readonly variants: readonly ScenarioVariant[];
  readonly problems: ScenarioProblem[];
} {
  const old = (doc as { version?: unknown } | null)?.version === 1;
  const parsed = old
    ? variantsV1Schema.transform(fromV1).safeParse(doc)
    : variantsSchema.safeParse(doc);
  const issues = (list: readonly { path: PropertyKey[]; message: string }[]): ScenarioProblem[] =>
    list.slice(0, 8).map((i) => ({
      file,
      id: undefined,
      message: `${i.path.length > 0 ? `${i.path.map(String).join(".")}: ` : ""}${i.message}`,
    }));
  if (!parsed.success) return { avatars: [], variants: [], problems: issues(parsed.error.issues) };
  const problems: ScenarioProblem[] = [];
  const seen = new Set<string>();
  for (const v of parsed.data.variants) {
    if (seen.has(v.id)) problems.push({ file, id: v.id, message: "Duplicate variant id." });
    seen.add(v.id);
  }
  const { avatars, variants } = parsed.data;
  const ids = new Set<string>();
  for (const a of avatars) {
    if (ids.has(a.id)) problems.push({ file, id: a.id, message: "Duplicate avatar id." });
    ids.add(a.id);
  }
  for (const v of variants)
    if (v.avatar !== undefined && !ids.has(v.avatar))
      problems.push({ file, id: v.id, message: `Unknown avatar "${v.avatar}".` });
  return { avatars, variants, problems };
}

/**
 * Parses and checks a `.scnr` document: the schema, then the variants file it names (read with
 * `read`), and that a package with variants has a library (and the reverse).
 */
export function readPackage(file: string, doc: unknown, read: PathReader): PackageResult {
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
  const { variants: variantsFile, ...rest } = parsed.data;
  const problems: ScenarioProblem[] = [];
  let variants: readonly ScenarioVariant[] = [];
  let avatars: readonly ScenarioAvatar[] = [];
  if (variantsFile !== undefined) {
    const text = read(variantsFile);
    if (text === undefined) {
      problems.push({
        file: variantsFile,
        id: undefined,
        message: "The variants file is missing.",
      });
    } else {
      const r = readVariants(variantsFile, text);
      variants = r.variants;
      avatars = r.avatars;
      problems.push(...r.problems);
    }
  }
  if (variantsFile !== undefined && !rest.library) {
    problems.push({ file, id: undefined, message: "Variants need a library of banks." });
  }
  if (rest.library && variantsFile === undefined) {
    problems.push({ file, id: undefined, message: "A library needs a variants file." });
  }
  const pkg: ScenarioPackage = { ...rest, variantsFile, avatars, variants };
  return { pkg: problems.length === 0 ? pkg : undefined, problems };
}

/** The variant with `id`, else the first one; undefined for a blueprint-only package. */
export function pickVariant(pkg: ScenarioPackage, id?: string): ScenarioVariant | undefined {
  return pkg.variants.find((v) => v.id === id) ?? pkg.variants[0];
}

/** The avatar with `id`, else the variant's own default, else the first one. */
export function pickAvatar(
  pkg: ScenarioPackage,
  v: ScenarioVariant,
  id?: string,
): ScenarioAvatar | undefined {
  const byId = (wanted: string | undefined) => pkg.avatars.find((a) => a.id === wanted);
  return byId(id) ?? byId(v.avatar) ?? pkg.avatars[0];
}

/** What a variant is called in lists: its job title, else its id. */
export function variantLabel(v: ScenarioVariant): string {
  return v.title || v.id;
}

/** The player of a run: the avatar in the variant's job and room. */
export function playerOf(v: ScenarioVariant, a: ScenarioAvatar): PlayerIdentity {
  return { name: a.name, title: v.title, startRoom: v.startRoom, person: a.person };
}

/**
 * A variant's starting values with an avatar's adjustments added, kept within the scales.
 * `reputation` is the rules' scale and start, used when the variant sets no Reputation.
 */
export function startWith(
  start: StartValues | undefined,
  by: AvatarAdjust | undefined,
  reputation: { readonly start: number; readonly min: number; readonly max: number },
): StartValues | undefined {
  if (!by) return start;
  const within = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  const social = { ...start?.social };
  for (const axis of SOCIAL_AXES) {
    const add = by.social?.[axis];
    if (add) social[axis] = within((social[axis] ?? 0) + add, SOCIAL_MIN, SOCIAL_MAX);
  }
  return {
    reputation: within(
      (start?.reputation ?? reputation.start) + (by.reputation ?? 0),
      reputation.min,
      reputation.max,
    ),
    social,
  };
}

/** Puts the avatar's name where a scenario's texts say `{player}`. */
export function withPlayerName<T>(value: T, name: string): T {
  if (typeof value === "string") return value.replaceAll("{player}", () => name) as T;
  if (Array.isArray(value)) return value.map((x: unknown) => withPlayerName(x, name)) as T;
  if (
    value === null ||
    typeof value !== "object" ||
    Object.getPrototypeOf(value) !== Object.prototype
  )
    return value;
  return Object.fromEntries(
    Object.entries(value).map(([k, x]) => [k, withPlayerName(x, name)]),
  ) as T;
}

/** Every file a package names (blueprint, library, every variant's Manifest elements), without repeats. */
export function packageFiles(pkg: ScenarioPackage): string[] {
  const out = new Set<string>([pkg.blueprint]);
  if (pkg.variantsFile !== undefined) out.add(pkg.variantsFile);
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
export interface LoadList {
  readonly paths: ScenarioPaths;
  readonly puzzleBanks: readonly { readonly gameType: string; readonly file: string }[];
}

/** The file list of a package's variant (the package must have a library). */
export function loadListOf(pkg: ScenarioPackage, v: ScenarioVariant): LoadList | undefined {
  const lib = pkg.library;
  if (!lib) return undefined;
  const paths: ScenarioPaths = {
    setup: v.config.setup,
    blueprint: pkg.blueprint,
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
    ...(v.config.access !== undefined ? { access: v.config.access } : {}),
    ...(v.config.pictures !== undefined ? { pictures: v.config.pictures } : {}),
    ...(lib.imageBank !== undefined ? { imageBank: lib.imageBank } : {}),
    ...(v.config.endings !== undefined ? { endings: v.config.endings } : {}),
    ...(lib.decorationBank !== undefined ? { decorationBank: lib.decorationBank } : {}),
    ...(lib.socialQuestionBank !== undefined ? { socialQuestionBank: lib.socialQuestionBank } : {}),
  };
  return { paths, puzzleBanks: lib.puzzleBanks };
}

/** The folder part of a path (`lib/furnishing-bank.json` → `lib/`; top level → ""). */
export function dirOf(path: string): string {
  return path.slice(0, path.lastIndexOf("/") + 1);
}
