import { checkDocument } from "./schemas";
import type { ScenarioFiles, ScenarioProblem, SetupV2 } from "./types";

/** Reads a bundled or picked file by its basename; undefined when it is missing. */
export type FileReader = (name: string) => unknown;

/** The setup's file slots, their formats and (for puzzle banks) the game type schema. */
const SLOTS: readonly (readonly [keyof SetupV2["files"], string])[] = [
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
const PUZZLE_SCHEMAS: Readonly<Record<string, string>> = { "sudoku-6x6": "sudoku-puzzles-bank" };

/** Result of {@link loadScenarioFiles}: the files when every schema check passed. */
export interface LoadedFiles {
  readonly files: ScenarioFiles | undefined;
  /** The floorplan document named by the setup (checked by the floorplan validator). */
  readonly floorplan: unknown;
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
 * Loads a setup v2 and every file it names, plus an optional building finishes file and its
 * decoration bank, checking each against its JSON schema (docs/workweek/content-formats.md).
 */
export function loadScenarioFiles(
  reader: FileReader,
  setupName: string,
  finishesName?: string,
): LoadedFiles {
  const problems: ScenarioProblem[] = [];
  const setup = read(reader, setupName, "9to5-setup", problems) as SetupV2 | undefined;
  if (!setup) return { files: undefined, floorplan: undefined, problems };
  const docs: Record<string, unknown> = {};
  for (const [slot, format] of SLOTS)
    docs[slot] = read(reader, setup.files[slot], format, problems);
  const puzzleBanks = setup.puzzleBanks.map((p) => {
    const extra = PUZZLE_SCHEMAS[p.gameType];
    if (!extra) {
      problems.push({ file: setupName, id: p.gameType, message: "Unknown game module." });
      return undefined;
    }
    const bank = read(reader, p.file, "9to5-puzzle-bank", problems, extra) as
      { gameType?: string } | undefined;
    if (bank && bank.gameType !== p.gameType) {
      problems.push({ file: p.file, id: p.gameType, message: "The bank's game type differs." });
    }
    return bank;
  });
  const finishes = finishesName
    ? read(reader, finishesName, "9to5-building-finishes", problems)
    : undefined;
  const bankName = (finishes as { decorationBank?: string } | undefined)?.decorationBank;
  const decorationBank = bankName
    ? read(reader, bankName, "9to5-decoration-bank", problems)
    : undefined;
  const floorplan = reader(setup.files.floorplan);
  if (floorplan === undefined) {
    problems.push({ file: setup.files.floorplan, id: undefined, message: "The file is missing." });
  }
  if (problems.length > 0) return { files: undefined, floorplan, problems };
  return {
    files: {
      ...(docs as Omit<ScenarioFiles, "setup" | "puzzleBanks" | "finishes" | "decorationBank">),
      setup,
      puzzleBanks: puzzleBanks as unknown as ScenarioFiles["puzzleBanks"],
      finishes: finishes as ScenarioFiles["finishes"],
      decorationBank: decorationBank as ScenarioFiles["decorationBank"],
    },
    floorplan,
    problems,
  };
}
