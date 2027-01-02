/** The characters file: who the player can be (SCR-700, SCR-851). */
import { z } from "zod";
import { HEIGHTS, SIZES, TOPS, BOTTOMS, GENDERS } from "../../core";
import { color, ID, CHARACTERS_FORMAT, CHARACTERS_VERSION, simplename } from "./formats";
import { REPUTATION_MARKS, SOCIAL_MARKS } from "../thoughts";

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
export const thoughts = z.strictObject({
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
export const characterV1 = z.strictObject({
  id: z.string().regex(ID, "must be lower-case words with dashes"),
  name: z.string().min(1).max(60),
  ...characterBody,
});

/** A full name as first and last: the last name is what follows the first space. */
function splitName(name: string): { firstName: string; lastName?: string } {
  const [firstName = "", ...rest] = name.trim().split(/\s+/);
  const lastName = rest.join(" ");
  return { firstName, ...(lastName ? { lastName } : {}) };
}

/** An old character in today's shape. */
export function fromNamed(old: z.infer<typeof characterV1>): z.infer<typeof character> {
  const { name, ...rest } = old;
  return { ...rest, ...splitName(name) };
}

/** A parsed character with its full name. */
export function withName(a: z.infer<typeof character>): WorldCharacter {
  return { ...a, name: a.lastName ? `${a.firstName} ${a.lastName}` : a.firstName };
}

const CHARACTERS_TEXT =
  "Who the player can be. Any character plays any scenario, so write {player} (full name), {first} or {last}, never a name, in the world's texts.";

/** The list inside version 2 scenarios files and version 1 characters files. */
export const characterListV1 = z.array(characterV1).min(1).describe(CHARACTERS_TEXT);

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

/** A character's greeting voice comes from the sounds of the audio bank. */
export const charactersMeta = { "x-uses": ["9to5-audio-bank"] };

/** One character: who the player is. */
export type WorldCharacter = z.infer<typeof character> & {
  /** First and last name together. */
  readonly name: string;
};

/** A character's strengths and weaknesses. */
export type CharacterAdjust = z.infer<typeof adjustments>;
