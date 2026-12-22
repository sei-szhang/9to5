import { checkDocument } from "./schemas";
import type { LoadList } from "./package";
import type { ScenarioFiles, ScenarioPaths, ScenarioProblem, Setup } from "./types";

/** Reads a file by its path in the scenario folder; undefined when it is missing. */
export type FileReader = (name: string) => unknown;

/** The setup's file slots, their formats and (for puzzle banks) the game type schema. */
const SLOTS: readonly (readonly [keyof ScenarioPaths, string])[] = [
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

/** Puzzle module schemas by game type (docs/workweek/minigames.md). */
const PUZZLE_SCHEMAS: Readonly<Record<string, string>> = {
  "sudoku-4x4": "sudoku-puzzles-bank",
  "sudoku-6x6": "sudoku-puzzles-bank",
};

/** Result of {@link loadScenarioFiles}: the files when every schema check passed. */
export interface LoadedFiles {
  readonly files: ScenarioFiles | undefined;
  /** The blueprint document named by the setup (checked by the blueprint validator). */
  readonly blueprint: unknown;
  readonly problems: readonly ScenarioProblem[];
}

function read(
  reader: FileReader,
  name: string,
  format: string,
  problems: ScenarioProblem[],
  extra?: string,
): unknown {
  const doc = reader(name);
  if (doc === undefined) {
    problems.push({ file: name, id: undefined, message: "The file is missing." });
    return undefined;
  }
  const found = checkDocument(name, doc, format, extra);
  problems.push(...found);
  return found.length === 0 ? doc : undefined;
}

/**
 * Loads a variant's setup and every file its list names (from the `.scnr` package), plus the
 * optional building finishes, Access element and decoration bank, checking each against its JSON schema
 * (docs/workweek/content-formats.md). Problems name files by their path in the folder.
 */
export function loadScenarioFiles(reader: FileReader, list: LoadList): LoadedFiles {
  const problems: ScenarioProblem[] = [];
  const { paths } = list;
  const setupDoc = read(reader, paths.setup, "9to5-setup", problems) as
    Omit<Setup, "files" | "puzzleBanks"> | undefined;
  const docs: Record<string, unknown> = {};
  for (const [slot, format] of SLOTS) {
    const file = paths[slot];
    if (file !== undefined) docs[slot] = read(reader, file, format, problems);
  }
  const puzzleBanks = list.puzzleBanks.map((p) => {
    const extra = PUZZLE_SCHEMAS[p.gameType];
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
  const finishes =
    paths.finishes !== undefined
      ? read(reader, paths.finishes, "9to5-building-finishes", problems)
      : undefined;
  const access =
    paths.access !== undefined ? read(reader, paths.access, "9to5-access", problems) : undefined;
  const decorationBank =
    paths.decorationBank !== undefined
      ? read(reader, paths.decorationBank, "9to5-decoration-bank", problems)
      : undefined;
  const socialQuestionBank =
    paths.socialQuestionBank !== undefined
      ? read(reader, paths.socialQuestionBank, "9to5-social-question-bank", problems)
      : undefined;
  const imageBank =
    paths.imageBank !== undefined
      ? read(reader, paths.imageBank, "9to5-image-bank", problems)
      : undefined;
  const pictures =
    paths.pictures !== undefined
      ? read(reader, paths.pictures, "9to5-picture-layout", problems)
      : undefined;
  const blueprint = reader(paths.blueprint);
  if (blueprint === undefined) {
    problems.push({ file: paths.blueprint, id: undefined, message: "The file is missing." });
  }
  if (!setupDoc || problems.length > 0) return { files: undefined, blueprint, problems };
  const setup: Setup = { ...setupDoc, files: paths, puzzleBanks: list.puzzleBanks };
  return {
    files: {
      ...(docs as Omit<
        ScenarioFiles,
        | "setup"
        | "puzzleBanks"
        | "finishes"
        | "access"
        | "decorationBank"
        | "socialQuestionBank"
        | "imageBank"
        | "pictures"
      >),
      setup,
      puzzleBanks: puzzleBanks as unknown as ScenarioFiles["puzzleBanks"],
      finishes: finishes as ScenarioFiles["finishes"],
      access: access as ScenarioFiles["access"],
      decorationBank: decorationBank as ScenarioFiles["decorationBank"],
      socialQuestionBank: socialQuestionBank as ScenarioFiles["socialQuestionBank"],
      imageBank: imageBank as ScenarioFiles["imageBank"],
      pictures: pictures as ScenarioFiles["pictures"],
    },
    blueprint,
    problems,
  };
}
