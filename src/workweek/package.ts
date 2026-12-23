import { upgradeAxisNames } from "./axis-names";
import { z } from "zod";
import { BOTTOMS, FACES, GENDERS, HEIGHTS, SIZES, TOPS } from "../core";
import { objectiveDays, startValues, carryOver, DIFFICULTIES } from "./objective-schema";
import type { StartValues } from "./objective-schema";
import { SOCIAL_AXES, SOCIAL_MAX, SOCIAL_MIN } from "./social";
import { REPUTATION_MARKS, SOCIAL_MARKS } from "./thoughts";
import type { ScenarioPaths, ScenarioProblem } from "./types";

/**
 * The `.scnr` scenario package (SCR-050, docs/spec/04-scenario-format.md): a JSON file named after its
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
export const VARIANTS_VERSION = 3;
/** Format id of the avatars file (`cfg/avatars.json`, SCR-700). */
export const AVATARS_FORMAT = "9to5-avatars";
/** The avatars file version this build reads. */
export const AVATARS_VERSION = 2;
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
  /** Music and sound clips (`9to5-audio-bank`, SCR-820). */
  audioBank: path.optional(),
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
  /** Clothes on the upper body, colored `clothingColor` (SCR-850); a long shirt when left out. */
  top: z.enum(TOPS).optional(),
  /** Clothes on the lower body; pants when left out. A dress covers them. */
  bottom: z.enum(BOTTOMS).optional(),
  bottomColor: color.optional(),
  gender: z
    .enum(GENDERS)
    .describe('Which greeting voices are theirs; "neutral" when left out, which allows all.')
    .optional(),
  voice: z
    .string()
    .min(1)
    .describe(
      'Greeting voice: "random" (any of the gender\'s voices each time, also when left out) or a voice clip id. Built-in female: game-hello-soft-f, -flat-f, -surprise-f, -energy-f. Male: game-hello-rough-m, -cheery-m, -vibrant-m, -profound-m. A neutral person may have any of them.',
    )
    .optional(),
});

/**
 * An avatar's looks: a person's without `face`, which follows Reputation (SCR-1470). Files that
 * still name one load, and it is dropped.
 */
export const avatarLookSchema = z.preprocess(
  (look) => {
    if (typeof look !== "object" || look === null || Array.isArray(look)) return look;
    return Object.fromEntries(Object.entries(look).filter(([key]) => key !== "face"));
  },
  personLookSchema.omit({ face: true }),
);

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
      skill: adjust.optional(),
      vibe: adjust.optional(),
      power: adjust.optional(),
      rules: adjust.optional(),
    })
    .optional(),
});

/** The longest first or last name. */
export const NAME_PART_MAX = 30;

const lines = z.array(z.string().min(1).max(120)).min(1).max(10);
const byMark = (marks: readonly number[]) =>
  z.strictObject(Object.fromEntries(marks.map((m) => [String(m), lines.optional()]))).optional();

/** Thought bubbles (SCR-854). */
const thoughts = z.strictObject({
  /** After leaving a minigame midway. */
  break: lines.optional(),
  reputation: byMark(REPUTATION_MARKS),
  skill: byMark(SOCIAL_MARKS),
  vibe: byMark(SOCIAL_MARKS),
  power: byMark(SOCIAL_MARKS),
  rules: byMark(SOCIAL_MARKS),
});

/** Everything about an avatar but its name. */
const avatarBody = {
  /** Looks: height, size, skin, clothing, hair and hair color (SCR-052). */
  person: avatarLookSchema.default({}),
  adjust: adjustments
    .describe(
      "Strengths and weaknesses, added to a variant's starting values. Keep them small: never enough to meet a Monday goal before the day begins or to start below a Reputation floor.",
    )
    .optional(),
};

/** Who the player is (SCR-620): a name, looks and optional strengths, separate from variants. */
const avatar = z.strictObject({
  id: z.string().regex(ID, "must be lower-case words with dashes"),
  /** What coworkers call the player; `{first}` in texts. */
  firstName: z.string().min(1).max(NAME_PART_MAX),
  /** `{last}` in texts. */
  lastName: z.string().max(NAME_PART_MAX).optional(),
  ...avatarBody,
  /** This avatar's own thoughts; each takes the place of everyone's for that mark. */
  thoughts: thoughts.optional(),
});

/** An avatar as files before version 2 wrote it: one `name` (SCR-851). */
const avatarV1 = z.strictObject({
  id: z.string().regex(ID, "must be lower-case words with dashes"),
  name: z.string().min(1).max(60),
  ...avatarBody,
});

/** A full name as first and last: the last name is what follows the first space. */
export function splitName(name: string): { firstName: string; lastName?: string } {
  const [firstName = "", ...rest] = name.trim().split(/\s+/);
  const lastName = rest.join(" ");
  return { firstName, ...(lastName ? { lastName } : {}) };
}

/** An old avatar in today's shape. */
function fromNamed(old: z.infer<typeof avatarV1>): z.infer<typeof avatar> {
  const { name, ...rest } = old;
  return { ...rest, ...splitName(name) };
}

/** A parsed avatar with its full name. */
function withName(a: z.infer<typeof avatar>): ScenarioAvatar {
  return { ...a, name: a.lastName ? `${a.firstName} ${a.lastName}` : a.firstName };
}

const config = z.strictObject({
  setup: path,
  furnishingLayout: path,
  playerSchedule: path,
  rules: path,
  finishes: path.optional(),
  /** Where pictures hang and lie (`9to5-picture-layout`, SCR-550). */
  pictures: path.optional(),
  /** Which clip plays where (`9to5-sound-layout`, SCR-820). */
  sounds: path.optional(),
  /** Locked doors and closed floors (`9to5-access`, SCR-201). */
  access: path.optional(),
  /** The texts a finished week ends with (`9to5-endings`, SCR-572). */
  endings: path.optional(),
  /** Things hidden in the building to find (`9to5-collectibles`, SCR-1070). */
  collectibles: path.optional(),
  /** Perks to buy with EP (`9to5-perks`, SCR-1290). */
  perks: path.optional(),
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
  /** A variant that must be beaten before this one can be started (SCR-1511). */
  requires: z
    .string()
    .regex(ID, "must be lower-case words with dashes")
    .optional()
    .describe(
      "The id of a variant listed before this one. This variant is locked until that one's week has been finished, with any ending and without auto play. Never on the first variant.",
    ),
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
  /** Below this Reputation the run is lost (SCR-1450). */
  minReputation: z
    .number()
    .min(0)
    .optional()
    .describe(
      "The lowest Reputation the player may have. The moment it falls below this, at any time of the run, the day ends in failure and the day or the run must be played again. Reputation exactly at this number is fine. Left out, it is 0. No avatar may start below it.",
    ),
  /** A strong day lowers the next day's PP goal (SCR-530). */
  carryOver: carryOver.optional(),
  /** The start-of-run popup text. */
  intro: intro.optional(),
  config,
});

const AVATARS_TEXT =
  "Who the player can be. Any avatar plays any variant, so write {player} (full name), {first} or {last}, never a name, in the scenario's texts.";

/** The list inside version 2 variants files and version 1 avatars files. */
const avatarListV1 = z.array(avatarV1).min(1).describe(AVATARS_TEXT);
const avatarList = z.array(avatar).min(1).describe(AVATARS_TEXT);

/** The zod schema of an avatars file (`cfg/avatars.json`), version 2 (SCR-851). */
export const avatarsSchema = z.strictObject({
  format: z.literal(AVATARS_FORMAT),
  version: z.literal(AVATARS_VERSION),
  id: z.string().regex(ID, "must be lower-case words with dashes").optional(),
  avatars: avatarList,
  thoughts: thoughts
    .describe(
      "What the player thinks in a bubble on reaching a Reputation or social capital mark (more intense toward the ends; write {first}, {last}, {player} or {title}), and after leaving a minigame.",
    )
    .optional(),
});

/** Version 1 of the avatars file (SCR-700): one `name` per avatar. It still loads. */
const avatarsV1Schema = z.strictObject({
  ...avatarsSchema.shape,
  version: z.literal(1),
  avatars: avatarListV1,
});

/** A version 1 avatars document as version 2; undefined when it is not one. */
export function upgradeAvatars(doc: unknown): z.infer<typeof avatarsSchema> | undefined {
  const old = avatarsV1Schema.safeParse(doc);
  if (!old.success) return undefined;
  return { ...old.data, version: AVATARS_VERSION, avatars: old.data.avatars.map(fromNamed) };
}

/** The zod schema of a variants file (`cfg/variants.json`), version 3. */
export const variantsSchema = z.strictObject({
  format: z.literal(VARIANTS_FORMAT),
  version: z.literal(VARIANTS_VERSION),
  id: z.string().regex(ID, "must be lower-case words with dashes").optional(),
  variants: z.array(variant).min(1),
});

/** The elements the variants file names, written into its schema (SCR-841). */
export const variantsMeta = {
  "x-uses": [
    "9to5-blueprint",
    // Daily objectives name tasks and epics.
    "9to5-task-bank",
    "9to5-avatars",
    "9to5-setup",
    "9to5-furnishing-layout",
    "9to5-player-schedule-setup",
    "9to5-gameplay-rules",
    "9to5-building-finishes",
    "9to5-picture-layout",
    "9to5-sound-layout",
    "9to5-access",
    "9to5-endings",
    "9to5-collectibles",
    "9to5-perks",
  ],
};

/** A version 2 file held the avatars beside the variants (SCR-620). */
const variantsV2Schema = z.strictObject({
  ...variantsSchema.shape,
  version: z.literal(2),
  avatars: avatarListV1,
});

/** A version 1 variant held its player (name, title, start room, looks) itself. */
const variantV1 = variant.omit({ title: true, startRoom: true, avatar: true }).extend({
  player: z.strictObject({
    name: z.string().min(1).max(60),
    title: z.string().max(80).default(""),
    startRoom: startRoom.optional(),
    person: avatarLookSchema.default({}),
  }),
});
const variantsV1Schema = z.strictObject({
  ...variantsSchema.shape,
  version: z.literal(1),
  variants: z.array(variantV1).min(1),
});

/**
 * A version 1 file as version 2: each player becomes an avatar named after its variant (players
 * with the same name and looks become one), which stays that variant's default.
 */
function fromV1(old: z.infer<typeof variantsV1Schema>): z.infer<typeof variantsV2Schema> {
  const avatars = new Map<string, z.infer<typeof avatarV1>>();
  const variants = old.variants.map(({ player, ...v }) => {
    const { name, title, person, startRoom: room } = player;
    const key = JSON.stringify([name, person]);
    const found = avatars.get(key) ?? { id: v.id, name, person };
    avatars.set(key, found);
    return { ...v, title, ...(room ? { startRoom: room } : {}), avatar: found.id };
  });
  return { ...old, version: 2, avatars: [...avatars.values()], variants };
}

/**
 * A version 1 or 2 variants document split into the two files of today: the avatars file and a
 * version 3 variants file. Undefined when the document holds no avatars or does not parse.
 */
export function splitAvatars(
  doc: unknown,
): { readonly avatars: object; readonly variants: object } | undefined {
  const raw = (doc ?? {}) as Record<string, unknown>;
  let old: Record<string, unknown> = raw;
  if (raw.version === 1) {
    const parsed = variantsV1Schema.safeParse(doc);
    if (!parsed.success) return undefined;
    old = fromV1(parsed.data);
  }
  const { avatars, ...rest } = old;
  if (!Array.isArray(avatars)) return undefined;
  const named = z.array(avatarV1).safeParse(avatars);
  if (!named.success) return undefined;
  return {
    avatars: {
      format: AVATARS_FORMAT,
      version: AVATARS_VERSION,
      avatars: named.data.map(fromNamed),
    },
    variants: { ...rest, version: VARIANTS_VERSION },
  };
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
  blueprint: path,
  library: library.optional(),
  /** Path of the variants file (`cfg/variants.json`); needed with a library. */
  variants: path.optional(),
  /** Path of the avatars file (`cfg/avatars.json`); needed with a version 3 variants file. */
  avatars: path.optional(),
});

/** A parsed `.scnr` file, as stored (the variants are only named). */
export type PackageFile = z.infer<typeof packageSchema>;
/** A package with its variants file read: `variants` holds the variants themselves. */
export interface ScenarioPackage extends Omit<PackageFile, "variants" | "avatars"> {
  /** Path of the variants file, when the package names one. */
  readonly variantsFile: string | undefined;
  /** Path of the avatars file, when the package names one. */
  readonly avatarsFile: string | undefined;
  readonly avatars: readonly ScenarioAvatar[];
  readonly variants: readonly ScenarioVariant[];
  /** Everyone's thoughts, from the avatars file. */
  readonly thoughts: z.infer<typeof thoughts> | undefined;
}
/** One avatar: who the player is. */
export type ScenarioAvatar = z.infer<typeof avatar> & {
  /** First and last name together. */
  readonly name: string;
};
/** An avatar's strengths and weaknesses. */
export type AvatarAdjust = z.infer<typeof adjustments>;
/** One variant: what a run is like and the Manifest elements it plays with. */
export type ScenarioVariant = z.infer<typeof variant>;
/** The start-of-run popup text of a variant. */
export type VariantIntro = z.infer<typeof intro>;
/** Who the player is in a run: the avatar with the variant's job title and start room. */
export interface PlayerIdentity {
  readonly name: string;
  readonly firstName: string;
  readonly lastName?: string | undefined;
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

/** The first problems of a failed parse, one per field. */
function issuesOf(
  file: string,
  list: readonly { path: PropertyKey[]; message: string }[],
): ScenarioProblem[] {
  return list.slice(0, 8).map((i) => ({
    file,
    id: undefined,
    message: `${i.path.length > 0 ? `${i.path.map(String).join(".")}: ` : ""}${i.message}`,
  }));
}

/** Ids used twice in a list, as problems. */
function duplicates(file: string, what: string, list: readonly { id: string }[]) {
  const seen = new Set<string>();
  const out: ScenarioProblem[] = [];
  for (const { id } of list) {
    if (seen.has(id)) out.push({ file, id, message: `Duplicate ${what} id.` });
    seen.add(id);
  }
  return out;
}

/** What a variants document holds; `avatars` only for versions 1 and 2, which held their own. */
export interface VariantsRead {
  readonly avatars: readonly ScenarioAvatar[] | undefined;
  readonly variants: readonly ScenarioVariant[];
  readonly problems: ScenarioProblem[];
}

/** Parses and checks a variants document; the variants, or the problems. */
export function readVariants(file: string, doc: unknown): VariantsRead {
  const version = (doc as { version?: unknown } | null)?.version;
  const parsed =
    version === 1
      ? variantsV1Schema.transform(fromV1).safeParse(doc)
      : version === 2
        ? variantsV2Schema.safeParse(doc)
        : variantsSchema.safeParse(doc);
  if (!parsed.success)
    return { avatars: undefined, variants: [], problems: issuesOf(file, parsed.error.issues) };
  const { variants } = parsed.data;
  const avatars =
    "avatars" in parsed.data ? parsed.data.avatars.map((a) => withName(fromNamed(a))) : undefined;
  return { avatars, variants, problems: duplicates(file, "variant", variants) };
}

/** Parses and checks an avatars document. */
export function readAvatars(
  file: string,
  doc: unknown,
): {
  readonly avatars: readonly ScenarioAvatar[];
  readonly thoughts?: z.infer<typeof thoughts> | undefined;
  readonly problems: ScenarioProblem[];
} {
  const old = upgradeAvatars(doc);
  if (old) return { avatars: old.avatars.map(withName), problems: [] };
  const parsed = avatarsSchema.safeParse(doc);
  if (!parsed.success) return { avatars: [], problems: issuesOf(file, parsed.error.issues) };
  const { avatars, thoughts: forAll } = parsed.data;
  return { avatars: avatars.map(withName), thoughts: forAll, problems: [] };
}

/** The variants and avatars a package names, from whichever files hold them. */
function readCast(
  file: string,
  variantsFile: string,
  avatarsFile: string | undefined,
  read: PathReader,
) {
  const missing = (path: string, what: string): ScenarioProblem => ({
    file: path,
    id: undefined,
    message: `The ${what} file is missing.`,
  });
  const doc = read(variantsFile);
  if (doc === undefined)
    return { avatars: [], variants: [], problems: [missing(variantsFile, "variants")] };
  const r = readVariants(variantsFile, doc);
  const problems = [...r.problems];
  let avatars = r.avatars ?? [];
  let forAll: ScenarioPackage["thoughts"];
  if (avatarsFile !== undefined) {
    const list = read(avatarsFile);
    if (list === undefined) problems.push(missing(avatarsFile, "avatars"));
    else {
      const a = readAvatars(avatarsFile, list);
      avatars = a.avatars;
      forAll = a.thoughts;
      problems.push(...a.problems);
    }
    if (r.avatars !== undefined)
      problems.push({
        file: variantsFile,
        id: undefined,
        message: `Avatars are in ${avatarsFile} now: remove "avatars" here and set "version" to ${String(VARIANTS_VERSION)}.`,
      });
  } else if (r.avatars === undefined && r.variants.length > 0) {
    problems.push({
      file,
      id: undefined,
      message: 'This variants file needs an avatars file: add "avatars": "cfg/avatars.json".',
    });
  }
  problems.push(...duplicates(avatarsFile ?? variantsFile, "avatar", avatars));
  const ids = new Set(avatars.map((a) => a.id));
  if (ids.size > 0)
    for (const v of r.variants)
      if (v.avatar !== undefined && !ids.has(v.avatar))
        problems.push({
          file: variantsFile,
          id: v.id,
          message: `Unknown avatar "${v.avatar}".`,
        });
  problems.push(...requiresProblems(variantsFile, r.variants));
  return { avatars, thoughts: forAll, variants: r.variants, problems };
}

/** A variant may require only one listed before it, so the first is never locked (SCR-1511). */
function requiresProblems(
  file: string,
  variants: readonly { readonly id: string; readonly requires?: string | undefined }[],
): ScenarioProblem[] {
  return variants.flatMap((v, i) => {
    if (v.requires === undefined || variants.slice(0, i).some((x) => x.id === v.requires))
      return [];
    const message = `"requires" must name a variant listed before this one, not "${v.requires}".`;
    return [{ file, id: v.id, message }];
  });
}

/**
 * Parses and checks a `.scnr` document: the schema, then the variants and avatars files it names
 * (read with `read`), and that a package with variants has a library (and the reverse).
 */
export function readPackage(file: string, doc: unknown, read: PathReader): PackageResult {
  const parsed = packageSchema.safeParse(doc);
  if (!parsed.success) {
    return { pkg: undefined, problems: issuesOf(file, parsed.error.issues) };
  }
  const { variants: variantsFile, avatars: avatarsFile, ...rest } = parsed.data;
  const cast =
    variantsFile === undefined
      ? { avatars: [], variants: [], problems: [] }
      : readCast(file, variantsFile, avatarsFile, (p) => upgradeAxisNames(read(p)));
  const problems: ScenarioProblem[] = [...cast.problems];
  if (variantsFile !== undefined && !rest.library) {
    problems.push({ file, id: undefined, message: "Variants need a library of banks." });
  }
  if (rest.library && variantsFile === undefined) {
    problems.push({ file, id: undefined, message: "A library needs a variants file." });
  }
  const { avatars, variants, thoughts: forAll } = cast;
  const pkg: ScenarioPackage = {
    ...rest,
    variantsFile,
    avatarsFile,
    avatars,
    variants,
    thoughts: forAll,
  };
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
  return {
    name: a.name,
    firstName: a.firstName,
    lastName: a.lastName,
    title: v.title,
    startRoom: v.startRoom,
    person: a.person,
  };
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

/** The names a scenario's texts can ask for. */
export interface PlayerNames {
  readonly name: string;
  readonly firstName: string;
  readonly lastName?: string | undefined;
}

/** Puts the avatar's names where texts say `{player}`, `{first}` or `{last}`. */
export function withPlayerName<T>(value: T, who: PlayerNames): T {
  if (typeof value === "string")
    return value.replace(/\{(player|first|last)\}/g, (_, key: string) =>
      key === "player" ? who.name : key === "first" ? who.firstName : (who.lastName ?? ""),
    ) as T;
  if (Array.isArray(value)) return value.map((x: unknown) => withPlayerName(x, who)) as T;
  if (
    value === null ||
    typeof value !== "object" ||
    Object.getPrototypeOf(value) !== Object.prototype
  )
    return value;
  return Object.fromEntries(
    Object.entries(value).map(([k, x]) => [k, withPlayerName(x, who)]),
  ) as T;
}

/** Every file a package names (blueprint, library, every variant's Manifest elements), without repeats. */
export function packageFiles(pkg: ScenarioPackage): string[] {
  const out = new Set<string>([pkg.blueprint]);
  if (pkg.variantsFile !== undefined) out.add(pkg.variantsFile);
  if (pkg.avatarsFile !== undefined) out.add(pkg.avatarsFile);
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
    ...(v.config.sounds !== undefined ? { sounds: v.config.sounds } : {}),
    ...(lib.audioBank !== undefined ? { audioBank: lib.audioBank } : {}),
    ...(v.config.endings !== undefined ? { endings: v.config.endings } : {}),
    ...(v.config.collectibles !== undefined ? { collectibles: v.config.collectibles } : {}),
    ...(v.config.perks !== undefined ? { perks: v.config.perks } : {}),
    ...(lib.decorationBank !== undefined ? { decorationBank: lib.decorationBank } : {}),
    ...(lib.socialQuestionBank !== undefined ? { socialQuestionBank: lib.socialQuestionBank } : {}),
  };
  return { paths, puzzleBanks: lib.puzzleBanks };
}

/** The folder part of a path (`lib/furnishing-bank.json` → `lib/`; top level → ""). */
export function dirOf(path: string): string {
  return path.slice(0, path.lastIndexOf("/") + 1);
}
