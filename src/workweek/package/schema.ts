/** The schema of the .world file itself and the package read from it. */
import { z } from "zod";
import { PACKAGE_FORMAT, PACKAGE_VERSION, simplename, text, date, path, library } from "./formats";
import { STYLE_IDS } from "../../core";
import type { thoughts } from "./characters";
import { type WorldCharacter } from "./characters";
import type { startRoom } from "./scenarios";
import { type WorldScenario } from "./scenarios";
import type { WorldProblem } from "../types";

const stationText = (max: number): z.ZodString => z.string().trim().min(1).max(max);

const startingPoint = z
  .strictObject({
    name: stationText(30)
      .optional()
      .describe(
        'What the thing is called: a singular noun that reads well after "your" and "the", such as "order board". "computer" when left out.',
      ),
    mark: stationText(8)
      .optional()
      .describe("One character or emoji shown over it and on the maps in place of the computer's."),
  })
  .describe(
    "The starting point a run starts beside, when it is not an ordinary computer. It changes words and the mark only; the object itself is the canStart workstation of the furnishing bank. The world's own texts should use the same words.",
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
type PackageFile = z.infer<typeof packageSchema>;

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
