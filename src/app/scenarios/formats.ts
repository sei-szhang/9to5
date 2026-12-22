import { GAME_TYPES, gameLabel } from "../../workweek";
import { AVATARS_FORMAT, PACKAGE_FORMAT, VARIANTS_FORMAT } from "../../workweek";

/** The section of the scenario an element sits in (SCR-054, SCR-400); `package` is the `.scnr`. */
export type FormatGroup = "package" | "blueprint" | "library" | "manifest";

/** What the editor knows about one JSON format: its short name, group and what it depends on. */
export interface FormatInfo {
  readonly format: string;
  /** Short, human-meaningful tab name; the file name stays in bold inside the tab. */
  readonly label: string;
  readonly group: FormatGroup;
  /** Formats whose current files an AI needs to see to write this one. */
  readonly depends: readonly string[];
  /** What the file holds, for the AI instructions; its rules are in `ai-prompts.ts`. */
  readonly about: string;
}

const FLOOR = "9to5-blueprint";
const TASK_BANK = "9to5-task-bank";

/** The format of a bank of minigame puzzles. */
export const PUZZLE_BANK = "9to5-puzzle-bank";

/** The banks a task plays from. A Manifest element that names tasks depends on them too. */
const TASK_PLAYS = ["9to5-trivia-bank", PUZZLE_BANK];

/** Every JSON format a scenario uses, in the order an AI should write them. */
export const FORMATS: readonly FormatInfo[] = [
  {
    format: PACKAGE_FORMAT,
    label: "Package",
    group: "package",
    depends: [],
    about: "the scenario package, which names the scenario and lists its files",
  },
  {
    format: FLOOR,
    label: "Blueprint",
    group: "blueprint",
    depends: [],
    about: "the building: floors, walls, spaces, doors, stairs and elevators",
  },
  {
    format: "9to5-furnishing-bank",
    label: "Assets",
    group: "library",
    depends: [],
    about: "the furniture and props that can be placed",
  },
  {
    format: "9to5-decoration-bank",
    label: "Decor",
    group: "library",
    depends: [],
    about: "the wall, floor and door finishes",
  },
  {
    format: "9to5-image-bank",
    label: "Images",
    group: "library",
    depends: [],
    about: "the pictures walls and floors can show",
  },
  {
    format: "9to5-audio-bank",
    label: "Audio",
    group: "library",
    depends: [],
    about: "music, sound effects and voices",
  },
  {
    format: "9to5-people-bank",
    label: "People",
    group: "library",
    depends: ["9to5-dialogue-bank"],
    about: "the coworkers: who they are, personality and looks",
  },
  {
    format: "9to5-dialogue-bank",
    label: "Dialogue",
    group: "library",
    depends: [],
    about: "what coworkers say",
  },
  {
    format: "9to5-social-question-bank",
    label: "Social",
    group: "library",
    depends: [],
    about: "the questions of the social test used without an AI",
  },
  {
    format: "9to5-task-bank",
    label: "Tasks",
    group: "library",
    depends: ["9to5-dialogue-bank", "9to5-trivia-bank", "9to5-puzzle-bank"],
    about: "the tasks the player can be offered, with rewards and timing",
  },
  {
    format: "9to5-schedule-bank",
    label: "Events",
    group: "library",
    depends: ["9to5-task-bank", "9to5-dialogue-bank"],
    about: "the emails and meetings of the week",
  },
  {
    format: "9to5-trivia-bank",
    label: "Trivia",
    group: "library",
    depends: [],
    about: "the multiple-choice questions",
  },
  {
    format: "9to5-puzzle-bank",
    label: "Minigames",
    group: "library",
    depends: [],
    about: "the minigame levels",
  },
  {
    format: "9to5-setup",
    label: "Coworkers",
    group: "manifest",
    depends: [
      FLOOR,
      "9to5-people-bank",
      "9to5-dialogue-bank",
      "9to5-task-bank",
      "9to5-furnishing-layout",
    ],
    about: "where coworkers stand or walk, and what they offer",
  },
  {
    format: "9to5-furnishing-layout",
    label: "Furnishings",
    group: "manifest",
    depends: [FLOOR, "9to5-furnishing-bank"],
    about: "where each furnishing goes",
  },
  {
    format: "9to5-player-schedule-setup",
    label: "Schedule",
    group: "manifest",
    depends: [FLOOR, "9to5-schedule-bank", "9to5-task-bank", "9to5-setup"],
    about: "which emails and meetings happen on which day",
  },
  {
    format: "9to5-gameplay-rules",
    label: "Rules",
    group: "manifest",
    depends: ["9to5-task-bank", "9to5-schedule-bank"],
    about: "the numbers behind rewards, penalties and timing",
  },
  {
    format: "9to5-building-finishes",
    label: "Finishes",
    group: "manifest",
    depends: [FLOOR, "9to5-decoration-bank"],
    about: "which finishes and windows rooms get",
  },
  {
    format: "9to5-picture-layout",
    label: "Pictures",
    group: "manifest",
    depends: [FLOOR, "9to5-image-bank", "9to5-building-finishes"],
    about: "which pictures hang on walls and lie on floors",
  },
  {
    format: "9to5-sound-layout",
    label: "Sounds",
    group: "manifest",
    depends: [FLOOR, "9to5-audio-bank", "9to5-people-bank"],
    about: "music per floor, sounds per event",
  },
  {
    format: "9to5-access",
    label: "Access",
    group: "manifest",
    depends: [FLOOR, "9to5-task-bank", "9to5-setup", "9to5-player-schedule-setup"],
    about: "which doors and floors start locked and when they open",
  },
  {
    format: "9to5-endings",
    label: "Endings",
    group: "manifest",
    depends: ["9to5-task-bank", "9to5-dialogue-bank", "9to5-schedule-bank"],
    about: "how a finished week ends",
  },
  {
    format: AVATARS_FORMAT,
    label: "Avatars",
    group: "manifest",
    depends: [],
    about: "the players",
  },
  {
    format: VARIANTS_FORMAT,
    label: "Variants",
    group: "manifest",
    depends: [
      FLOOR,
      AVATARS_FORMAT,
      "9to5-setup",
      "9to5-furnishing-layout",
      "9to5-player-schedule-setup",
      "9to5-gameplay-rules",
      "9to5-building-finishes",
      "9to5-picture-layout",
      "9to5-sound-layout",
      "9to5-access",
      "9to5-endings",
    ],
    about: "the ways to play: job, intro, start room, elements",
  },
];

/**
 * The formats whose ids or keys each format names, for the help diagram and, through
 * {@link dependenciesOf}, the editor's "Dependencies" buttons. Narrower than {@link FormatInfo.depends}, which is what an AI needs to read.
 */
export const USES: Readonly<Partial<Record<string, readonly string[]>>> = {
  "9to5-dialogue-bank": [FLOOR, "9to5-people-bank"],
  "9to5-task-bank": [FLOOR, "9to5-trivia-bank", "9to5-puzzle-bank", "9to5-setup"],
  "9to5-schedule-bank": ["9to5-task-bank", "9to5-dialogue-bank"],
  "9to5-setup": [
    FLOOR,
    "9to5-people-bank",
    "9to5-dialogue-bank",
    "9to5-task-bank",
    "9to5-furnishing-layout",
  ],
  "9to5-furnishing-layout": [FLOOR, "9to5-furnishing-bank"],
  "9to5-player-schedule-setup": ["9to5-schedule-bank", "9to5-task-bank", "9to5-setup"],
  "9to5-building-finishes": [FLOOR, "9to5-decoration-bank"],
  "9to5-picture-layout": [FLOOR, "9to5-image-bank"],
  "9to5-sound-layout": [FLOOR, "9to5-audio-bank", "9to5-people-bank"],
  "9to5-access": [FLOOR],
  "9to5-endings": ["9to5-task-bank", "9to5-dialogue-bank"],
  [VARIANTS_FORMAT]: [
    FLOOR,
    // Daily objectives name tasks and epics.
    TASK_BANK,
    AVATARS_FORMAT,
    "9to5-setup",
    "9to5-furnishing-layout",
    "9to5-player-schedule-setup",
    "9to5-gameplay-rules",
    "9to5-building-finishes",
    "9to5-picture-layout",
    "9to5-sound-layout",
    "9to5-access",
    "9to5-endings",
  ],
};

/**
 * The formats behind an element's "Dependencies" buttons: the ones it names and, for a Manifest
 * element that names tasks, the banks those tasks play (trivia and minigames).
 */
export function dependenciesOf(format: string): readonly string[] {
  const named = USES[format] ?? [];
  if (infoOf(format)?.group !== "manifest" || !named.includes(TASK_BANK)) return named;
  return [...new Set([...named, ...TASK_PLAYS])];
}

/** The info of a format, or undefined for an unknown one. */
export function infoOf(format: string): FormatInfo | undefined {
  return FORMATS.find((f) => f.format === format);
}

/** The `format` and `version` of a JSON text; both undefined when it does not parse. */
export function peekFormat(text: string | undefined): {
  readonly format: string | undefined;
  readonly version: unknown;
  readonly parsed: boolean;
} {
  if (text === undefined) return { format: undefined, version: undefined, parsed: false };
  try {
    const doc = JSON.parse(text) as unknown;
    if (typeof doc !== "object" || doc === null || Array.isArray(doc)) {
      return { format: undefined, version: undefined, parsed: true };
    }
    const d = doc as Record<string, unknown>;
    return {
      format: typeof d.format === "string" ? d.format : undefined,
      version: d.version,
      parsed: true,
    };
  } catch {
    return { format: undefined, version: undefined, parsed: false };
  }
}

/** The game a puzzle bank says it is for, when it can be read. */
function gameOf(text: string | undefined): string | undefined {
  try {
    const game = (JSON.parse(text ?? "null") as { gameType?: unknown } | null)?.gameType;
    return typeof game === "string" ? game : undefined;
  } catch {
    return undefined;
  }
}

/** The files with the puzzle banks among them put in the game's order, Sudoku first. */
export function byGame(
  names: readonly string[],
  textOf: (name: string) => string | undefined,
): string[] {
  const rank = (n: string): number => {
    const game = gameOf(textOf(n));
    const i = game === undefined ? -1 : GAME_TYPES.indexOf(game);
    return i < 0 ? GAME_TYPES.length : i;
  };
  return [...names].sort((a, b) => rank(a) - rank(b));
}

/**
 * Short tab names for files: a puzzle bank's game, else the format's label, or the file's base name
 * when the format is unknown. Two files of one name (two layouts) keep their base names after it.
 */
export function tabLabels(
  names: readonly string[],
  formatOfFile: (name: string) => string | undefined,
  textOf: (name: string) => string | undefined = () => undefined,
): Map<string, string> {
  const base = (n: string): string => (n.split("/").pop() ?? n).replace(/\.(json|scnr)$/, "");
  const label = (n: string): string => {
    const f = formatOfFile(n);
    const game = f === PUZZLE_BANK ? gameOf(textOf(n)) : undefined;
    if (game !== undefined) return gameLabel(game);
    return (f ? infoOf(f)?.label : undefined) ?? base(n);
  };
  const counts = new Map<string, number>();
  for (const n of names) counts.set(label(n), (counts.get(label(n)) ?? 0) + 1);
  return new Map(
    names.map((n) => [n, (counts.get(label(n)) ?? 0) > 1 ? `${label(n)}: ${base(n)}` : label(n)]),
  );
}
