import { upgradeAxisNames } from "./axis-names";
import { withoutRetired } from "./perks";
import { checkDocument } from "./schemas";
import { moduleSchemaName } from "./minigames";
import type { LoadList } from "./package";
import type { WorldFiles, WorldPaths, WorldProblem, Setup } from "./types";

/** Reads a file by its path in the world folder; undefined when it is missing. */
export type FileReader = (name: string) => unknown;

/** The setup's file slots, their formats and (for puzzle banks) the game type schema. */
const SLOTS: readonly (readonly [keyof WorldPaths, string])[] = [
  ["furnishingBank", "9to5-furnishing-bank"],
  ["furnishingLayout", "9to5-furnishing-layout"],
  ["peopleBank", "9to5-people-bank"],
  ["dialogueBank", "9to5-dialogue-bank"],
  ["triviaBank", "9to5-trivia-bank"],
  ["taskBank", "9to5-task-bank"],
  ["scheduleBank", "9to5-schedule-bank"],
  ["playerSchedule", "9to5-player-schedule-setup"],
  ["rules", "9to5-gameplay-rules"],
];

/** The files a scenario may leave out; a slot it does not name stays undefined. */
const OPTIONAL_SLOTS: typeof SLOTS = [
  ["finishes", "9to5-building-finishes"],
  ["access", "9to5-access"],
  ["endings", "9to5-endings"],
  ["collectibles", "9to5-collectibles"],
  ["perks", "9to5-perks"],
  ["decorationBank", "9to5-decoration-bank"],
  ["questionBank", "9to5-question-bank"],
  ["imageBank", "9to5-image-bank"],
  ["pictures", "9to5-picture-layout"],
  ["audioBank", "9to5-audio-bank"],
  ["sounds", "9to5-sound-layout"],
];

/** The elements in which a scenario may have parts of its own. */
const SHARED_SLOTS = ["access", "playerSchedule", "sounds"] as const;

/**
 * A shared element as one scenario plays it: each field its `scenarios` entry names takes the place
 * of the file's own. `scenarios` stays, so that unknown ids can be reported.
 */
export function forOwnScenario<T>(doc: T, scenarioId: string | undefined): T {
  const own = (doc as { scenarios?: Record<string, object> } | undefined)?.scenarios;
  const mine = scenarioId === undefined ? undefined : own?.[scenarioId];
  return mine ? { ...doc, ...mine } : doc;
}

/** The questions NPCs ask, as the bank holds them; none when the world names no bank. */
function questionsOf(doc: unknown): WorldFiles["questionBank"] {
  const bank = doc as Partial<WorldFiles["questionBank"]> | undefined;
  const empty = { format: "9to5-question-bank", reputation: [], social: [] } as const;
  return { ...empty, ...bank };
}

/** Result of {@link loadWorldFiles}: the files when every schema check passed. */
export interface LoadedFiles {
  readonly files: WorldFiles | undefined;
  /** The blueprint document named by the setup (checked by the blueprint validator). */
  readonly blueprint: unknown;
  readonly problems: readonly WorldProblem[];
}

function read(
  reader: FileReader,
  name: string,
  format: string,
  problems: WorldProblem[],
  extra?: string,
): unknown {
  const named = upgradeAxisNames(reader(name));
  const doc = format === "9to5-perks" ? withoutRetired(named) : named;
  if (doc === undefined) {
    problems.push({ file: name, id: undefined, message: "The file is missing." });
    return undefined;
  }
  const found = checkDocument(name, doc, format, extra);
  problems.push(...found);
  return found.length === 0 ? doc : undefined;
}

/**
 * Loads a scenario's setup and every file its list names (from the `.world` package), plus the
 * optional building finishes, Access element and decoration bank, checking each against its JSON schema
 * (docs/spec/04-world-format.md). Problems name files by their path in the folder.
 */
export function loadWorldFiles(reader: FileReader, list: LoadList): LoadedFiles {
  const problems: WorldProblem[] = [];
  const { paths } = list;
  const setupDoc = read(reader, paths.setup, "9to5-setup", problems) as
    Omit<Setup, "files" | "puzzleBanks"> | undefined;
  const docs: Record<string, unknown> = {};
  for (const [slot, format] of SLOTS) {
    const file = paths[slot];
    if (file !== undefined) docs[slot] = read(reader, file, format, problems);
  }
  const puzzleBanks = list.puzzleBanks.map((p) => {
    const extra = moduleSchemaName(p.gameType);
    if (!extra) {
      problems.push({ file: p.file, id: p.gameType, message: "Unknown game module." });
      return undefined;
    }
    const bank = read(reader, p.file, "9to5-puzzle-bank", problems, extra) as
      { gameType?: string } | undefined;
    if (bank && bank.gameType !== p.gameType) {
      problems.push({ file: p.file, id: p.gameType, message: "The bank's game type differs." });
    }
    return bank;
  });
  for (const [slot, format] of OPTIONAL_SLOTS) {
    const file = paths[slot];
    if (file !== undefined) docs[slot] = read(reader, file, format, problems);
  }
  for (const slot of SHARED_SLOTS) docs[slot] = forOwnScenario(docs[slot], list.scenarioId);
  const blueprint = reader(paths.blueprint);
  if (blueprint === undefined) {
    problems.push({ file: paths.blueprint, id: undefined, message: "The file is missing." });
  }
  if (!setupDoc || problems.length > 0) return { files: undefined, blueprint, problems };
  const setup: Setup = { ...setupDoc, files: paths, puzzleBanks: list.puzzleBanks };
  return {
    files: {
      ...(docs as Omit<WorldFiles, "setup" | "puzzleBanks">),
      questionBank: questionsOf(docs.questionBank),
      setup,
      puzzleBanks: puzzleBanks as unknown as WorldFiles["puzzleBanks"],
      ...(list.days !== undefined ? { days: list.days } : {}),
      ...(list.startingPoint !== undefined ? { startingPoint: list.startingPoint } : {}),
    },
    blueprint,
    problems,
  };
}
