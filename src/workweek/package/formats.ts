/** The package files' format names, versions and the field shapes they share. */
import { z } from "zod";

/** Format id of a `.world` package file. */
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

/** Ids: lower-case words with dashes. */
export const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

const DATE = /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2})?)?$/;

/** A path to a file of the package, relative to its folder. */
export const path = z.string().regex(PATH, "must be a path such as lib/people-bank.json (no ../)");

/** Any text. */
export const text = z.string();

/** A date, or a date and time. */
export const date = z.string().regex(DATE, "must be a date such as 2026-12-21");

/** The short name a file is shown by. */
export const simplename = z
  .string()
  .min(1)
  .max(40)
  .describe("The element's short name: what its tab is called in the World Editor.");

/** The library files a package lists. */
export const library = z.strictObject({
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

/** A color as #RRGGBB. */
export const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "must be a color such as #C46A39");
