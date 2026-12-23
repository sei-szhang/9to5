import { packageSchema } from "../../workweek";

/** Where a file the editor adds goes, by format, and what names it in the world (SCR-471). */
export interface Slot {
  readonly path: string;
  /** The `.world` field that names the file itself (the scenarios and characters files). */
  readonly top?: "scenarios" | "characters";
  /** The `.world` `library` key or scenario `config` key; the scenarios file has neither. */
  readonly library?: string;
  readonly config?: string;
}

const bank = (key: string, file: string): Slot => ({ path: `lib/${file}.json`, library: key });
const config = (key: string, file: string): Slot => ({ path: `cfg/${file}.json`, config: key });

/** One slot per Library and Manifest format. */
export const SLOTS: Readonly<Record<string, Slot>> = {
  "9to5-furnishing-bank": bank("furnishingBank", "furnishing-bank"),
  "9to5-decoration-bank": bank("decorationBank", "decoration-bank"),
  "9to5-image-bank": bank("imageBank", "image-bank"),
  "9to5-audio-bank": bank("audioBank", "audio-bank"),
  "9to5-people-bank": bank("peopleBank", "people-bank"),
  "9to5-dialogue-bank": bank("dialogueBank", "dialogue-bank"),
  "9to5-social-question-bank": bank("socialQuestionBank", "social-question-bank"),
  "9to5-task-bank": bank("taskBank", "task-bank"),
  "9to5-schedule-bank": bank("scheduleBank", "schedule-bank"),
  "9to5-trivia-bank": bank("triviaBank", "trivia-bank"),
  "9to5-puzzle-bank": bank("puzzleBanks", "sudoku-puzzles-bank"),
  "9to5-scenarios": { path: "cfg/scenarios.json", top: "scenarios" },
  "9to5-characters": { path: "cfg/characters.json", top: "characters" },
  "9to5-setup": config("setup", "setup"),
  "9to5-furnishing-layout": config("furnishingLayout", "furnishings"),
  "9to5-player-schedule-setup": config("playerSchedule", "player-schedule-setup"),
  "9to5-gameplay-rules": config("rules", "gameplay-rules"),
  "9to5-building-finishes": config("finishes", "building-finishes"),
  "9to5-picture-layout": config("pictures", "pictures"),
  "9to5-sound-layout": config("sounds", "sounds"),
  "9to5-access": config("access", "access"),
  "9to5-endings": config("endings", "endings"),
  "9to5-collectibles": config("collectibles", "collectibles"),
  "9to5-perks": config("perks", "perks"),
};

/** The game of a new puzzle bank that does not say. */
const PUZZLE_GAME = "sudoku-4x4";

type Json = Record<string, unknown>;
const asObject = (text: string | undefined): Json | undefined => {
  try {
    const doc = JSON.parse(text ?? "null") as unknown;
    return typeof doc === "object" && doc !== null && !Array.isArray(doc)
      ? (doc as Json)
      : undefined;
  } catch {
    return undefined;
  }
};
const isPuzzleBank = (text: string): boolean => asObject(text)?.format === "9to5-puzzle-bank";
const pretty = (doc: Json): string => JSON.stringify(doc, null, 2);

/** Names a bank file in the package's library unless the library has one already. */
function nameBank(pkg: Json, key: string, path: string, text: string | undefined): boolean {
  const library = { ...((pkg.library ?? {}) as Json) };
  const now = library[key];
  if (key === "puzzleBanks") {
    // One bank per game.
    const game = asObject(text)?.gameType;
    const gameType = typeof game === "string" ? game : PUZZLE_GAME;
    const banks = Array.isArray(now) ? (now as Json[]) : [];
    if (banks.some((b) => b.gameType === gameType || b.file === path)) return false;
    library[key] = [...banks, { gameType, file: path }];
  } else {
    if (now !== undefined) return false;
    library[key] = path;
  }
  pkg.library = library;
  return true;
}

/** Names a config file in every scenario that has none of its kind; the new scenarios text. */
function nameConfig(text: string | undefined, key: string, path: string): string | undefined {
  const doc = asObject(text);
  if (!doc || !Array.isArray(doc.scenarios)) return undefined;
  const scenarios = (doc.scenarios as Json[]).map((v) => {
    const now = (v.config ?? {}) as Json;
    if (now[key] !== undefined) return v;
    return { ...v, config: { ...now, [key]: path } };
  });
  const changed = scenarios.some((v, i) => v !== (doc.scenarios as Json[])[i]);
  return changed ? pretty({ ...doc, scenarios }) : undefined;
}

/** What linking new files changed, and the files that cannot be named yet. */
export interface Linked {
  readonly changed: ReadonlyMap<string, string>;
  readonly unnamed: readonly string[];
}

/** The banks, scenarios and characters files among `fresh`, named in the package; the paths it named. */
function nameInPackage(
  pkg: Json,
  fresh: readonly Slot[],
  texts: ReadonlyMap<string, string>,
): string[] {
  const named: string[] = [];
  for (const s of fresh) {
    if (s.library !== undefined) {
      if (nameBank(pkg, s.library, s.path, texts.get(s.path))) named.push(s.path);
    } else if (s.top !== undefined && pkg[s.top] === undefined) {
      pkg[s.top] = s.path;
      named.push(s.path);
    }
  }
  return named;
}

/** The scenarios text with the configs among `fresh` named in it, or undefined when unchanged. */
function nameInVariants(text: string | undefined, fresh: readonly Slot[]): string | undefined {
  let now = text;
  for (const s of fresh) {
    if (s.config !== undefined) now = nameConfig(now, s.config, s.path) ?? now;
  }
  return now === text ? undefined : now;
}

/**
 * A file added in an empty tab becomes part of the world when it is saved: it is named in the
 * `.world` (banks, scenarios and characters files) or in the scenarios (configs). `texts` is the world as it
 * will be on disk and `saving` the files being saved. A package takes banks only as a complete
 * set with a scenarios file, so a world without a library keeps the files unnamed until it has
 * them all.
 */
export function linkNewFiles(
  texts: ReadonlyMap<string, string>,
  saving: readonly string[],
  metaFile: string,
): Linked {
  const changed = new Map<string, string>();
  const pkg = asObject(texts.get(metaFile));
  if (!pkg) return { changed, unnamed: [] };
  // Besides the usual file of each format, every other puzzle bank: there is one per game.
  const banks = [...texts]
    .filter(([path, text]) => path !== SLOTS["9to5-puzzle-bank"]?.path && isPuzzleBank(text))
    .map(([path]) => ({ path, library: "puzzleBanks" }));
  const slots = [...Object.values(SLOTS).filter((s) => texts.has(s.path)), ...banks];
  const fresh = pkg.library === undefined ? slots : slots.filter((s) => saving.includes(s.path));
  const next: Json = { ...pkg };
  const named = nameInPackage(next, fresh, texts);
  if (named.length > 0) {
    const whole = (next.library === undefined) === (next.scenarios === undefined);
    if (!whole || !packageSchema.safeParse(next).success) return { changed, unnamed: named };
    changed.set(metaFile, pretty(next));
  }
  if (typeof next.scenarios === "string") {
    const text = nameInVariants(texts.get(next.scenarios), fresh);
    if (text !== undefined) changed.set(next.scenarios, text);
  }
  return { changed, unnamed: [] };
}
