import { upgradeAxisNames } from "./axis-names";
import { STATION_APPS, type StartingPoint } from "./starting-point";
import { z } from "zod";
import { BOTTOMS, GENDERS, HEIGHTS, SIZES, STYLE_IDS, TOPS } from "../core";
import { objectiveDays, startValues, carryOver, DIFFICULTIES } from "./objective-schema";
import type { StartValues } from "./objective-schema";
import { SOCIAL_AXES, SOCIAL_MAX, SOCIAL_MIN } from "./social";
import { REPUTATION_MARKS, SOCIAL_MARKS } from "./thoughts";
import type { WorldPaths, WorldProblem } from "./types";

/**
 * The `.world` world package (SCR-050, docs/spec/04-world-format.md): a JSON file named after its
 * folder (`full-world-test/full-world-test.world`) that says who made the world, lists
 * every file it is made of, and names its scenarios file. Like a C# `.csproj`, it is the one file
 * that ties the folder together: the blueprint sits in `bp/`, banks in `lib/`, the Manifest elements (and the
 * scenarios file) in `cfg/`.
 */
export const PACKAGE_FORMAT = "9to5-world";
/** The package version this build reads. */
export const PACKAGE_VERSION = 3;
/** Format id of the scenarios file (`cfg/scenarios.json`, SCR-061). */
export const SCENARIOS_FORMAT = "9to5-scenarios";
/** The scenarios file version this build reads. */
export const SCENARIOS_VERSION = 3;
/** Format id of the characters file (`cfg/characters.json`, SCR-700). */
export const CHARACTERS_FORMAT = "9to5-characters";
/** The characters file version this build reads. */
export const CHARACTERS_VERSION = 2;
/** File extension of a world package. */
export const PACKAGE_EXT = ".world";

/** A path inside the world folder: lower-case segments, `/` between them, ending in `.json`. */
const PATH = /^(?:[a-z0-9][a-z0-9_-]*\/)*[a-z0-9][a-z0-9._-]*\.json$/;
const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2})?)?$/;

const path = z.string().regex(PATH, "must be a path such as lib/people-bank.json (no ../)");
const text = z.string();
const date = z.string().regex(DATE, "must be a date such as 2026-12-21");
const simplename = z
  .string()
  .min(1)
  .max(40)
  .describe("The element's short name: what its tab is called in the World Editor.");

const library = z.strictObject({
  furnishingBank: path,
  decorationBank: path.optional(),
  /** Pictures for walls and floors (`9to5-image-bank`, SCR-550). */
  imageBank: path.optional(),
  /** Music and sound clips (`9to5-audio-bank`, SCR-820). */
  audioBank: path.optional(),
  /** The questions NPCs ask: work talks and the social test (`9to5-question-bank`). */
  questionBank: path.optional(),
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

/** The range of a scenario's `helpCooldownHours` (SCR-130). */
export const HELP_COOLDOWN_HOURS = { min: 1, max: 8, default: 2 } as const;

const startRoom = z.strictObject({ floorId: z.string().min(1), spaceId: z.string().min(1) });

/** How far one character adjustment can move a starting value. */
export const ADJUST_MAX = 30;
const adjust = z.number().int().min(-ADJUST_MAX).max(ADJUST_MAX);

/** A character's strengths and weaknesses: added to the scenario's starting values (SCR-620). */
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

/** Everything about a character but its name. */
const characterBody = {
  /** Looks: height, size, skin, clothing, hair and hair color (SCR-052). */
  person: personLookSchema.default({}),
  adjust: adjustments
    .describe(
      "Strengths and weaknesses, added to a scenario's starting values. Keep them small: never enough to meet a Monday goal before the day begins or to start below a Reputation floor.",
    )
    .optional(),
};

/** Who the player is (SCR-620): a name, looks and optional strengths, separate from scenarios. */
const character = z.strictObject({
  id: z.string().regex(ID, "must be lower-case words with dashes"),
  /** What NPCs call the player; `{first}` in texts. */
  firstName: z.string().min(1).max(NAME_PART_MAX),
  /** `{last}` in texts. */
  lastName: z.string().max(NAME_PART_MAX).optional(),
  ...characterBody,
  /** This character's own thoughts; each takes the place of everyone's for that mark. */
  thoughts: thoughts.optional(),
});

/** A character as files before version 2 wrote it: one `name` (SCR-851). */
const characterV1 = z.strictObject({
  id: z.string().regex(ID, "must be lower-case words with dashes"),
  name: z.string().min(1).max(60),
  ...characterBody,
});

/** A full name as first and last: the last name is what follows the first space. */
export function splitName(name: string): { firstName: string; lastName?: string } {
  const [firstName = "", ...rest] = name.trim().split(/\s+/);
  const lastName = rest.join(" ");
  return { firstName, ...(lastName ? { lastName } : {}) };
}

/** An old character in today's shape. */
function fromNamed(old: z.infer<typeof characterV1>): z.infer<typeof character> {
  const { name, ...rest } = old;
  return { ...rest, ...splitName(name) };
}

/** A parsed character with its full name. */
function withName(a: z.infer<typeof character>): WorldCharacter {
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
  /** The world's background story: where and why. */
  background: z.string().min(1).max(900).optional(),
  /** What this level is (its setting and difficulty). */
  level: z.string().min(1).max(600).optional(),
  /** Who the player is in this scenario. */
  role: z.string().min(1).max(600).optional(),
  /** What the player is trying to do. */
  goal: z.string().min(1).max(600).optional(),
});

/** The rules of a Challenge scenario (SCR-1630): a pure test, with a few lives and no hints. */
const challenge = z.strictObject({
  /** Reputation a miss takes: a wrong or late answer, an unsolved minigame, or Abandon. */
  missCost: z.number().int().min(1).max(100),
  /** Seconds to answer each quiz question; the word count decides outside a Challenge. */
  seconds: z.number().int().min(5).max(120),
  /** PP for each right answer, or solved minigame. */
  ppPerRight: z.number().int().min(0).max(100),
  /**
   * The ways through the building. A path is its `finalTask` with the tasks that one requires;
   * once it is answered, the `trophy` (a furnishing placement) ends the run and wins it.
   */
  paths: z
    .array(
      z.strictObject({
        finalTask: z.string().min(1),
        trophy: z.string().min(1),
        /** A collectible that appears once the path is done, to show which paths were. */
        collectible: z.string().min(1).optional(),
      }),
    )
    .min(1),
});

const scenario = z.strictObject({
  id: z.string().regex(ID, "must be lower-case words with dashes"),
  /** A scenario that must be beaten before this one can be started (SCR-1511). */
  requires: z
    .string()
    .regex(ID, "must be lower-case words with dashes")
    .optional()
    .describe(
      "The id of a scenario listed before this one. This scenario is locked until that one's week has been finished, with any ending and without auto play. Never on the first scenario.",
    ),
  /** Hint cooldown in in-game hours, 1 to 8 (difficulty); hints are ready again every morning. */
  helpCooldownHours: z
    .number()
    .min(HELP_COOLDOWN_HOURS.min)
    .max(HELP_COOLDOWN_HOURS.max)
    .default(HELP_COOLDOWN_HOURS.default),
  /** The job title; what the scenario is called in lists when it has no episode name. */
  title: z.string().max(80).default(""),
  /** The episode name, when a world's scenarios are episodes of one story (SCR-1520). */
  episode: z
    .string()
    .min(1)
    .max(60)
    .optional()
    .describe(
      'What the scenario is called in lists, such as "Ep. 2: Return to Sender". The title stays the job title. Left out, lists show the title.',
    ),
  startRoom: startRoom.optional(),
  /** The character used when none is chosen; else the first one. */
  character: z.string().regex(ID, "must be lower-case words with dashes").optional(),
  /** How hard the author rates this scenario (SCR-530). */
  difficulty: z.enum(DIFFICULTIES).optional(),
  /** Values the run starts with, in place of the world's defaults (SCR-530). */
  start: startValues.optional(),
  /** What each day asks for; a day left out asks for nothing (SCR-530). */
  objectives: objectiveDays.optional(),
  /** Below this Reputation the run is lost (SCR-1450). */
  minReputation: z
    .number()
    .min(0)
    .optional()
    .describe(
      "The lowest Reputation the player may have. The moment it falls below this, at any time of the run, the day ends in failure and the day or the run must be played again. Reputation exactly at this number is fine. Left out, it is 0. No character may start below it.",
    ),
  /** Makes the scenario a Challenge (SCR-1630). */
  challenge: challenge
    .optional()
    .describe(
      "Makes the scenario a Challenge: each miss costs Reputation (start and minReputation set the misses allowed in the run), quiz NPCs are asked with Start, there is no hint, auto play, social test or day clock, each attempt draws new questions with the answers shuffled, each right answer pays PP, and the trophy of a finished path ends and wins the run. Such a scenario has no perks, and its world may have no starting point.",
    ),
  /** A strong day lowers the next day's PP goal (SCR-530). */
  carryOver: carryOver.optional(),
  /** The start-of-run popup text. */
  intro: intro.optional(),
  config,
});

const CHARACTERS_TEXT =
  "Who the player can be. Any character plays any scenario, so write {player} (full name), {first} or {last}, never a name, in the world's texts.";

/** The list inside version 2 scenarios files and version 1 characters files. */
const characterListV1 = z.array(characterV1).min(1).describe(CHARACTERS_TEXT);
const characterList = z.array(character).min(1).describe(CHARACTERS_TEXT);

/** The zod schema of a characters file (`cfg/characters.json`), version 2 (SCR-851). */
export const charactersSchema = z.strictObject({
  format: z.literal(CHARACTERS_FORMAT),
  version: z.literal(CHARACTERS_VERSION),
  simplename,
  id: z.string().regex(ID, "must be lower-case words with dashes").optional(),
  characters: characterList,
  thoughts: thoughts
    .describe(
      "What the player thinks in a bubble on reaching a Reputation or social capital mark (more intense toward the ends; write {first}, {last}, {player} or {title}), and after leaving a minigame.",
    )
    .optional(),
});

/** Version 1 of the characters file (SCR-700): one `name` per character. It still loads. */
const charactersV1Schema = z.strictObject({
  ...charactersSchema.shape,
  version: z.literal(1),
  simplename: simplename.optional(),
  characters: characterListV1,
});

/** A version 1 characters document as version 2; undefined when it is not one. */
export function upgradeCharacters(doc: unknown): z.infer<typeof charactersSchema> | undefined {
  const old = charactersV1Schema.safeParse(doc);
  if (!old.success) return undefined;
  return {
    ...old.data,
    simplename: old.data.simplename ?? "Characters",
    version: CHARACTERS_VERSION,
    characters: old.data.characters.map(fromNamed),
  };
}

/** The zod schema of a scenarios file (`cfg/scenarios.json`), version 3. */
export const scenariosSchema = z.strictObject({
  format: z.literal(SCENARIOS_FORMAT),
  version: z.literal(SCENARIOS_VERSION),
  simplename,
  id: z.string().regex(ID, "must be lower-case words with dashes").optional(),
  scenarios: z.array(scenario).min(1),
});

/** A character's greeting voice comes from the sounds of the audio bank. */
export const charactersMeta = { "x-uses": ["9to5-audio-bank"] };

/** The elements the scenarios file names, written into its schema (SCR-841). */
export const scenariosMeta = {
  "x-uses": [
    "9to5-blueprint",
    // Daily objectives name tasks and epics.
    "9to5-task-bank",
    "9to5-characters",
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

/** A version 2 file held the characters beside the scenarios (SCR-620). */
const scenariosV2Schema = z.strictObject({
  ...scenariosSchema.shape,
  version: z.literal(2),
  simplename: simplename.optional(),
  characters: characterListV1,
});

/** A version 1 scenario held its player (name, title, start room, looks) itself. */
const scenarioV1 = scenario.omit({ title: true, startRoom: true, character: true }).extend({
  player: z.strictObject({
    name: z.string().min(1).max(60),
    title: z.string().max(80).default(""),
    startRoom: startRoom.optional(),
    person: personLookSchema.default({}),
  }),
});
const scenariosV1Schema = z.strictObject({
  ...scenariosSchema.shape,
  version: z.literal(1),
  simplename: simplename.optional(),
  scenarios: z.array(scenarioV1).min(1),
});

/**
 * A version 1 file as version 2: each player becomes a character named after its scenario (players
 * with the same name and looks become one), which stays that scenario's default.
 */
function fromV1(old: z.infer<typeof scenariosV1Schema>): z.infer<typeof scenariosV2Schema> {
  const characters = new Map<string, z.infer<typeof characterV1>>();
  const scenarios = old.scenarios.map(({ player, ...v }) => {
    const { name, title, person, startRoom: room } = player;
    const key = JSON.stringify([name, person]);
    const found = characters.get(key) ?? { id: v.id, name, person };
    characters.set(key, found);
    return { ...v, title, ...(room ? { startRoom: room } : {}), character: found.id };
  });
  return { ...old, version: 2, characters: [...characters.values()], scenarios };
}

/**
 * A version 1 or 2 scenarios document split into the two files of today: the characters file and a
 * version 3 scenarios file. Undefined when the document holds no characters or does not parse.
 */
export function splitCharacters(
  doc: unknown,
): { readonly characters: object; readonly scenarios: object } | undefined {
  const raw = (doc ?? {}) as Record<string, unknown>;
  let old: Record<string, unknown> = raw;
  if (raw.version === 1) {
    const parsed = scenariosV1Schema.safeParse(doc);
    if (!parsed.success) return undefined;
    old = fromV1(parsed.data);
  }
  const { characters, ...rest } = old;
  if (!Array.isArray(characters)) return undefined;
  const named = z.array(characterV1).safeParse(characters);
  if (!named.success) return undefined;
  return {
    characters: {
      format: CHARACTERS_FORMAT,
      version: CHARACTERS_VERSION,
      simplename: "Characters",
      characters: named.data.map(fromNamed),
    },
    scenarios: { simplename: "Scenarios", ...rest, version: SCENARIOS_VERSION },
  };
}

const stationText = (max: number): z.ZodString => z.string().trim().min(1).max(max);
const stationApp = z.strictObject({
  name: stationText(24).optional().describe("The app's name."),
  icon: stationText(8).optional().describe("The app's icon: one character or emoji."),
});
const startingPoint = z
  .strictObject({
    name: stationText(30)
      .optional()
      .describe(
        'What the thing is called: a singular noun that reads well after "your" and "the", such as "order board". "computer" when left out.',
      ),
    desktop: stationText(30)
      .optional()
      .describe('The title of its main screen; "Desktop" when left out.'),
    mark: stationText(8)
      .optional()
      .describe("One character or emoji shown over it and on the maps in place of the computer's."),
    apps: z
      .strictObject(
        Object.fromEntries(STATION_APPS.map((id) => [id, stationApp.optional()])) as Record<
          (typeof STATION_APPS)[number],
          z.ZodOptional<typeof stationApp>
        >,
      )
      .optional()
      .describe(
        'Names and icons of its apps ("ai" is the AI chat); an app left out keeps its usual ones.',
      ),
  })
  .describe(
    "The starting point a run starts beside, when it is not an ordinary computer. It changes words, icons and marks only; the object itself is the canStart workstation of the furnishing bank. The world's own texts should use the same words.",
  );

/** The zod schema of a `.world` file, version 3. */
export const packageSchema = z.strictObject({
  format: z.literal(PACKAGE_FORMAT),
  version: z.literal(PACKAGE_VERSION),
  simplename,
  name: z.string().trim().min(1),
  description: text.optional(),
  author: text.optional(),
  source: text.optional(),
  created: date.optional(),
  modified: date.optional(),
  days: z
    .number()
    .int()
    .min(1)
    .max(5)
    .optional()
    .describe(
      "How many days this world is played, from Monday: 1 is Monday only, 5 (also when left out) is Monday to Friday. The last one ends the run. Every list of days in the Manifest holds exactly these days.",
    ),
  style: z
    .enum(STYLE_IDS)
    .optional()
    .describe(
      'The rendering style this world is drawn in unless the player picks another in Settings; "lifelike" when left out. It changes looks only.',
    ),
  startingPoint: startingPoint.optional(),
  blueprint: path,
  library: library.optional(),
  /** Path of the scenarios file (`cfg/scenarios.json`); needed with a library. */
  scenarios: path.optional(),
  /** Path of the characters file (`cfg/characters.json`); needed with a version 3 scenarios file. */
  characters: path.optional(),
});

/** A parsed `.world` file, as stored (the scenarios are only named). */
export type PackageFile = z.infer<typeof packageSchema>;
/** A package with its scenarios file read: `scenarios` holds the scenarios themselves. */
export interface WorldPackage extends Omit<PackageFile, "scenarios" | "characters"> {
  /** Path of the scenarios file, when the package names one. */
  readonly scenariosFile: string | undefined;
  /** Path of the characters file, when the package names one. */
  readonly charactersFile: string | undefined;
  readonly characters: readonly WorldCharacter[];
  readonly scenarios: readonly WorldScenario[];
  /** Everyone's thoughts, from the characters file. */
  readonly thoughts: z.infer<typeof thoughts> | undefined;
}
/** One character: who the player is. */
export type WorldCharacter = z.infer<typeof character> & {
  /** First and last name together. */
  readonly name: string;
};
/** A character's strengths and weaknesses. */
export type CharacterAdjust = z.infer<typeof adjustments>;
/** One scenario: what a run is like and the Manifest elements it plays with. */
export type WorldScenario = z.infer<typeof scenario>;
/** The start-of-run popup text of a scenario. */
export type ScenarioIntro = z.infer<typeof intro>;
/** Who the player is in a run: the character with the scenario's job title and start room. */
export interface PlayerIdentity {
  readonly name: string;
  readonly firstName: string;
  readonly lastName?: string | undefined;
  readonly title: string;
  readonly startRoom?: z.infer<typeof startRoom> | undefined;
  readonly person: WorldCharacter["person"];
}

/** Result of {@link readPackage}. */
export interface PackageResult {
  readonly pkg: WorldPackage | undefined;
  readonly problems: readonly WorldProblem[];
}

/** The package file name of a folder: `<folder>.world`. */
export function packageName(folder: string): string {
  return `${folder.slice(folder.lastIndexOf("/") + 1)}${PACKAGE_EXT}`;
}

/** True for a package file name (at the top of a folder). */
export function isPackageFile(name: string): boolean {
  return !name.includes("/") && name.endsWith(PACKAGE_EXT);
}

/** Reads a file of the world folder by its path: the parsed JSON, or undefined when missing. */
export type PathReader = (path: string) => unknown;

/** The first problems of a failed parse, one per field. */
function issuesOf(
  file: string,
  list: readonly { path: PropertyKey[]; message: string }[],
): WorldProblem[] {
  return list.slice(0, 8).map((i) => ({
    file,
    id: undefined,
    message: `${i.path.length > 0 ? `${i.path.map(String).join(".")}: ` : ""}${i.message}`,
  }));
}

/** Ids used twice in a list, as problems. */
function duplicates(file: string, what: string, list: readonly { id: string }[]) {
  const seen = new Set<string>();
  const out: WorldProblem[] = [];
  for (const { id } of list) {
    if (seen.has(id)) out.push({ file, id, message: `Duplicate ${what} id.` });
    seen.add(id);
  }
  return out;
}

/** What a scenarios document holds; `characters` only for versions 1 and 2, which held their own. */
export interface ScenariosRead {
  readonly characters: readonly WorldCharacter[] | undefined;
  readonly scenarios: readonly WorldScenario[];
  readonly problems: WorldProblem[];
}

/** Parses and checks a scenarios document; the scenarios, or the problems. */
export function readScenarios(file: string, doc: unknown): ScenariosRead {
  const version = (doc as { version?: unknown } | null)?.version;
  const parsed =
    version === 1
      ? scenariosV1Schema.transform(fromV1).safeParse(doc)
      : version === 2
        ? scenariosV2Schema.safeParse(doc)
        : scenariosSchema.safeParse(doc);
  if (!parsed.success)
    return { characters: undefined, scenarios: [], problems: issuesOf(file, parsed.error.issues) };
  const { scenarios } = parsed.data;
  const characters =
    "characters" in parsed.data
      ? parsed.data.characters.map((a) => withName(fromNamed(a)))
      : undefined;
  return { characters, scenarios, problems: duplicates(file, "scenario", scenarios) };
}

/** Parses and checks a characters document. */
export function readCharacters(
  file: string,
  doc: unknown,
): {
  readonly characters: readonly WorldCharacter[];
  readonly thoughts?: z.infer<typeof thoughts> | undefined;
  readonly problems: WorldProblem[];
} {
  const old = upgradeCharacters(doc);
  if (old) return { characters: old.characters.map(withName), problems: [] };
  const parsed = charactersSchema.safeParse(doc);
  if (!parsed.success) return { characters: [], problems: issuesOf(file, parsed.error.issues) };
  const { characters, thoughts: forAll } = parsed.data;
  return { characters: characters.map(withName), thoughts: forAll, problems: [] };
}

/** The scenarios and characters a package names, from whichever files hold them. */
function readCast(
  file: string,
  scenariosFile: string,
  charactersFile: string | undefined,
  read: PathReader,
) {
  const missing = (path: string, what: string): WorldProblem => ({
    file: path,
    id: undefined,
    message: `The ${what} file is missing.`,
  });
  const doc = read(scenariosFile);
  if (doc === undefined)
    return { characters: [], scenarios: [], problems: [missing(scenariosFile, "scenarios")] };
  const r = readScenarios(scenariosFile, doc);
  const problems = [...r.problems];
  let characters = r.characters ?? [];
  let forAll: WorldPackage["thoughts"];
  if (charactersFile !== undefined) {
    const list = read(charactersFile);
    if (list === undefined) problems.push(missing(charactersFile, "characters"));
    else {
      const a = readCharacters(charactersFile, list);
      characters = a.characters;
      forAll = a.thoughts;
      problems.push(...a.problems);
    }
    if (r.characters !== undefined)
      problems.push({
        file: scenariosFile,
        id: undefined,
        message: `Characters are in ${charactersFile} now: remove "characters" here and set "version" to ${String(SCENARIOS_VERSION)}.`,
      });
  } else if (r.characters === undefined && r.scenarios.length > 0) {
    problems.push({
      file,
      id: undefined,
      message:
        'This scenarios file needs a characters file: add "characters": "cfg/characters.json".',
    });
  }
  problems.push(...duplicates(charactersFile ?? scenariosFile, "character", characters));
  const ids = new Set(characters.map((a) => a.id));
  if (ids.size > 0)
    for (const v of r.scenarios)
      if (v.character !== undefined && !ids.has(v.character))
        problems.push({
          file: scenariosFile,
          id: v.id,
          message: `Unknown character "${v.character}".`,
        });
  problems.push(...requiresProblems(scenariosFile, r.scenarios));
  problems.push(...sharedProblems(scenariosFile, r.scenarios));
  problems.push(...challengePerkProblems(scenariosFile, r.scenarios));
  return { characters, thoughts: forAll, scenarios: r.scenarios, problems };
}

/** A Challenge scenario names no perks file (SCR-1630). */
function challengePerkProblems(
  file: string,
  scenarios: readonly {
    readonly id: string;
    readonly challenge?: unknown;
    readonly config: { readonly perks?: string | undefined };
  }[],
): WorldProblem[] {
  return scenarios
    .filter((v) => v.challenge !== undefined && v.config.perks !== undefined)
    .map((v) => ({ file, id: v.id, message: "A Challenge has no perks." }));
}

/** The elements a world has one of: a scenario's own parts go inside the file. */
const SHARED_ELEMENTS = ["access", "playerSchedule", "sounds"] as const;

function sharedProblems(
  file: string,
  scenarios: readonly { readonly config: WorldScenario["config"] }[],
): WorldProblem[] {
  return SHARED_ELEMENTS.flatMap((key) => {
    const [first, ...others] = new Set(scenarios.flatMap((v) => v.config[key] ?? []));
    return others.map((other) => ({
      file,
      id: undefined,
      message: `A world has one ${key} file: every scenario names "${first ?? ""}", not "${other}". Put what differs under "scenarios" in that file.`,
    }));
  });
}

/** A scenario may require only one listed before it, so the first is never locked (SCR-1511). */
function requiresProblems(
  file: string,
  scenarios: readonly { readonly id: string; readonly requires?: string | undefined }[],
): WorldProblem[] {
  return scenarios.flatMap((v, i) => {
    if (v.requires === undefined || scenarios.slice(0, i).some((x) => x.id === v.requires))
      return [];
    const message = `"requires" must name a scenario listed before this one, not "${v.requires}".`;
    return [{ file, id: v.id, message }];
  });
}

/**
 * Parses and checks a `.world` document: the schema, then the scenarios and characters files it names
 * (read with `read`), and that a package with scenarios has a library (and the reverse).
 */
export function readPackage(file: string, doc: unknown, read: PathReader): PackageResult {
  const parsed = packageSchema.safeParse(doc);
  if (!parsed.success) {
    return { pkg: undefined, problems: issuesOf(file, parsed.error.issues) };
  }
  const { scenarios: scenariosFile, characters: charactersFile, ...rest } = parsed.data;
  const cast =
    scenariosFile === undefined
      ? { characters: [], scenarios: [], problems: [] }
      : readCast(file, scenariosFile, charactersFile, (p) => upgradeAxisNames(read(p)));
  const problems: WorldProblem[] = [...cast.problems];
  if (scenariosFile !== undefined && !rest.library) {
    problems.push({ file, id: undefined, message: "Scenarios need a library of banks." });
  }
  if (rest.library && scenariosFile === undefined) {
    problems.push({ file, id: undefined, message: "A library needs a scenarios file." });
  }
  const { characters, scenarios, thoughts: forAll } = cast;
  const pkg: WorldPackage = {
    ...rest,
    scenariosFile,
    charactersFile,
    characters,
    scenarios,
    thoughts: forAll,
  };
  return { pkg: problems.length === 0 ? pkg : undefined, problems };
}

/** The scenario with `id`, else the first one; undefined for a blueprint-only package. */
export function pickScenario(pkg: WorldPackage, id?: string): WorldScenario | undefined {
  return pkg.scenarios.find((v) => v.id === id) ?? pkg.scenarios[0];
}

/** The character with `id`, else the scenario's own default, else the first one. */
export function pickCharacter(
  pkg: WorldPackage,
  v: WorldScenario,
  id?: string,
): WorldCharacter | undefined {
  const byId = (wanted: string | undefined) => pkg.characters.find((a) => a.id === wanted);
  return byId(id) ?? byId(v.character) ?? pkg.characters[0];
}

/** What a scenario is called in lists: its episode name, else its job title, else its id. */
export function scenarioLabel(v: WorldScenario): string {
  return v.episode ?? (v.title || v.id);
}

/** The player of a run: the character in the scenario's job and room. */
export function playerOf(v: WorldScenario, a: WorldCharacter): PlayerIdentity {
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
 * A scenario's starting values with a character's adjustments added, kept within the scales.
 * `reputation` is the rules' scale and start, used when the scenario sets no Reputation.
 */
export function startWith(
  start: StartValues | undefined,
  by: CharacterAdjust | undefined,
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

/** The names a world's texts can ask for. */
export interface PlayerNames {
  readonly name: string;
  readonly firstName: string;
  readonly lastName?: string | undefined;
}

/** Puts the character's names where texts say `{player}`, `{first}` or `{last}`. */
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

/** Every file a package names (blueprint, library, every scenario's Manifest elements), without repeats. */
export function packageFiles(pkg: WorldPackage): string[] {
  const out = new Set<string>([pkg.blueprint]);
  if (pkg.scenariosFile !== undefined) out.add(pkg.scenariosFile);
  if (pkg.charactersFile !== undefined) out.add(pkg.charactersFile);
  if (pkg.library) {
    const { puzzleBanks, ...banks } = pkg.library;
    for (const p of Object.values(banks)) if (p !== undefined) out.add(p);
    for (const p of puzzleBanks) out.add(p.file);
  }
  for (const v of pkg.scenarios)
    for (const p of Object.values(v.config)) if (p !== undefined) out.add(p);
  return [...out];
}

/** The file paths one scenario loads with, for {@link loadWorldFiles}. */
export interface LoadList {
  readonly paths: WorldPaths;
  /** The scenario loaded, for the parts of the shared elements that are its own. */
  readonly scenarioId?: string | undefined;
  /** The package's `days`. */
  readonly days?: number | undefined;
  /** The package's `startingPoint`. */
  readonly startingPoint?: StartingPoint | undefined;
  readonly puzzleBanks: readonly { readonly gameType: string; readonly file: string }[];
}

/** The file list of a package's scenario (the package must have a library). */
export function loadListOf(pkg: WorldPackage, v: WorldScenario): LoadList | undefined {
  const lib = pkg.library;
  if (!lib) return undefined;
  const paths: WorldPaths = {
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
    ...(lib.questionBank !== undefined ? { questionBank: lib.questionBank } : {}),
  };
  return {
    paths,
    scenarioId: v.id,
    puzzleBanks: lib.puzzleBanks,
    ...(pkg.days ? { days: pkg.days } : {}),
    ...(pkg.startingPoint ? { startingPoint: pkg.startingPoint } : {}),
  };
}

/** The folder part of a path (`lib/furnishing-bank.json` → `lib/`; top level → ""). */
export function dirOf(path: string): string {
  return path.slice(0, path.lastIndexOf("/") + 1);
}
