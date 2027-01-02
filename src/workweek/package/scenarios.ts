/** The scenarios file and its older versions. */
import { z } from "zod";
import {
  path,
  ID,
  SCENARIOS_FORMAT,
  SCENARIOS_VERSION,
  simplename,
  CHARACTERS_FORMAT,
  CHARACTERS_VERSION,
} from "./formats";
import { DIFFICULTIES, startValues, objectiveDays, carryOver } from "../objective-schema";
import { WEEKDAY_KEYS } from "../../core";
import { characterListV1, personLookSchema, characterV1, fromNamed } from "./characters";

/** Where a run starts. */
export const startRoom = z.strictObject({ floorId: z.string().min(1), spaceId: z.string().min(1) });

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
  /** Reputation a miss takes: a wrong or late answer, or an unsolved minigame. */
  missCost: z.number().int().min(1).max(100),
  /** Seconds to answer each quiz question; the word count decides outside a Challenge. */
  seconds: z.number().int().min(5).max(120),
  /** PP for each right answer; a solved minigame pays it by speed, half at the time limit. */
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
  /** How far this week moves every networking need; by difficulty when left out (SCR-2672). */
  networkStep: z
    .number()
    .int()
    .min(0)
    .max(30)
    .optional()
    .describe(
      "Points added to what every person with a color asks before they can be networked with, in this scenario. Left out: 0 easy, 3 medium, 6 hard, 9 extreme.",
    ),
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
      "Makes the scenario a Challenge: each miss costs Reputation (start and minReputation set the misses allowed in the run), quiz NPCs are asked with Start, there is no hint, auto play, social test or day clock, each attempt draws new questions with the answers shuffled, each right answer pays PP, and the trophy of a finished path ends and wins the run, which alone records the PP. Such a scenario has no perks, and its world may have no starting point.",
    ),
  /** A strong day lowers the next day's PP goal (SCR-530). */
  carryOver: carryOver.optional(),
  /** Social interaction starts on this day (SCR-2420). */
  socialFrom: z
    .enum(WEEKDAY_KEYS)
    .optional()
    .describe(
      "The first day people ask social questions and a chat can score social capital. Before it there is neither. Left out, it is Monday.",
    ),
  /** The start-of-run popup text. */
  intro: intro.optional(),
  config,
});

/** The zod schema of a scenarios file (`cfg/scenarios.json`), version 3. */
export const scenariosSchema = z.strictObject({
  format: z.literal(SCENARIOS_FORMAT),
  version: z.literal(SCENARIOS_VERSION),
  simplename,
  id: z.string().regex(ID, "must be lower-case words with dashes").optional(),
  scenarios: z.array(scenario).min(1),
});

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
export const scenariosV2Schema = z.strictObject({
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

/** Version 1 of the scenarios file. It still loads. */
export const scenariosV1Schema = z.strictObject({
  ...scenariosSchema.shape,
  version: z.literal(1),
  simplename: simplename.optional(),
  scenarios: z.array(scenarioV1).min(1),
});

/**
 * A version 1 file as version 2: each player becomes a character named after its scenario (players
 * with the same name and looks become one), which stays that scenario's default.
 */
export function fromV1(old: z.infer<typeof scenariosV1Schema>): z.infer<typeof scenariosV2Schema> {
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

/** One scenario: what a run is like and the Manifest elements it plays with. */
export type WorldScenario = z.infer<typeof scenario>;

/** The start-of-run popup text of a scenario. */
export type ScenarioIntro = z.infer<typeof intro>;
