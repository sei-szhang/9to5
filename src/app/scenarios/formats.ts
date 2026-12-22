import { PACKAGE_FORMAT, VARIANTS_FORMAT } from "../../workweek";

/** Where a file sits in the Scenario Editor (SCR-054). */
export type FormatGroup = "package" | "blueprint" | "library" | "config";

/** What the editor knows about one JSON format: its short name, group and what it depends on. */
export interface FormatInfo {
  readonly format: string;
  /** Short, human-meaningful tab name; the file name stays in bold inside the tab. */
  readonly label: string;
  readonly group: FormatGroup;
  /** Formats whose current files an AI needs to see to write this one. */
  readonly depends: readonly string[];
  /** One line for the AI instructions: what the file holds. */
  readonly about: string;
}

const FLOOR = "9to5-blueprint";

/** Every JSON format a scenario uses, in the order an AI should write them. */
export const FORMATS: readonly FormatInfo[] = [
  {
    format: PACKAGE_FORMAT,
    label: "Package",
    group: "package",
    depends: [],
    about:
      "the scenario package: name, author, the list of files and the name of the variants file",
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
    about: "the furniture and props that can be placed, with models and sizes",
  },
  {
    format: "9to5-decoration-bank",
    label: "Decor",
    group: "library",
    depends: [],
    about: "the wall, floor and door finishes and their palettes",
  },
  {
    format: "9to5-people-bank",
    label: "People",
    group: "library",
    depends: ["9to5-dialogue-bank"],
    about:
      "the coworkers: names, titles, personalities, looks and social capital ranges (per axis competence, warmth, assertiveness and conventionality, three {min, max} ranges of whole numbers -3..3 that fit the personality)",
  },
  {
    format: "9to5-dialogue-bank",
    label: "Dialogue",
    group: "library",
    depends: [],
    about:
      "what coworkers say, grouped by personality and situation; each work-talk prompt has exactly three answers with a Reputation reward and penalty, each with its chance (adding to 100), mixing risky and safe answers",
  },
  {
    format: "9to5-social-question-bank",
    label: "Social",
    group: "library",
    depends: [],
    about:
      'the questions "Test social interaction" asks when no AI is connected, each with exactly three answers; the coworker\'s three social capital ranges are mapped to the answers at random',
  },
  {
    format: "9to5-task-bank",
    label: "Tasks",
    group: "library",
    depends: ["9to5-dialogue-bank", "9to5-trivia-bank", "9to5-puzzle-bank"],
    about:
      "the tasks that can be offered: type, difficulty, rewards (EP, PP and, optionally, the doors and floors a fully right result unlocks) and timing; a task may require other tasks (requires, no circles, never on meeting tasks) and belong to an epic (epicId, defined in epics with a name, description and optional reward); a required task must be offered before the task that waits for it can be taken",
  },
  {
    format: "9to5-schedule-bank",
    label: "Events",
    group: "library",
    depends: ["9to5-task-bank", "9to5-dialogue-bank"],
    about:
      "the emails of the week and the meeting templates: title, the ordered meeting tasks they run (trivia or minigame tasks only), optional opening dialogue lines, and optional promptIds, reputation questions from the Dialogue library asked after the tasks",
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
    label: "Puzzles",
    group: "library",
    depends: [],
    about: "the minigame boards (4x4 Sudoku; 6x6 also works)",
  },
  {
    format: "9to5-setup",
    label: "Coworkers",
    group: "config",
    depends: [FLOOR, "9to5-people-bank", "9to5-dialogue-bank", "9to5-task-bank"],
    about:
      "where coworkers stand or walk (random rooms or a route, at random or scheduled times) and which dialogue and tasks they are bound to; a day may also have a meetingOffer (a meeting candidate of that day, optionally Reputation-gated) they invite the player to",
  },
  {
    format: "9to5-furnishing-layout",
    label: "Furnishings",
    group: "config",
    depends: [FLOOR, "9to5-furnishing-bank"],
    about: "where each furnishing goes in which room, with any mix of palettes (paletteId)",
  },
  {
    format: "9to5-player-schedule-setup",
    label: "Schedule",
    group: "config",
    depends: [FLOOR, "9to5-schedule-bank", "9to5-task-bank"],
    about:
      "which emails arrive when and the meeting candidates of each day: meetingsToSelect of them are drawn with the run seed (they may overlap, all end by 16:30, in a room key from the Coworkers config); a meeting reaches the calendar only when the player accepts it, from an email with meetingCandidateId or from a coworker whose day in the Coworkers config has a meetingOffer; if neither offers it, the game sends an Inbox invitation at appearsAt (default 09:00)",
  },
  {
    format: "9to5-gameplay-rules",
    label: "Rules",
    group: "config",
    depends: ["9to5-task-bank", "9to5-schedule-bank"],
    about: "the numbers behind gameplay: rewards, penalties and timing",
  },
  {
    format: "9to5-building-finishes",
    label: "Finishes",
    group: "config",
    depends: [FLOOR, "9to5-decoration-bank"],
    about: "which finish each room, wall and floor gets, and its windows (procedural and manual)",
  },
  {
    format: "9to5-access",
    label: "Access",
    group: "config",
    depends: [FLOOR, "9to5-task-bank", "9to5-setup", "9to5-player-schedule-setup"],
    about:
      "optional: which doors start open or closed and locked or unlocked, which floors start inaccessible, and when each unlocks (unlocksAt, a day and time) if a task reward does not unlock it first (reward.unlock in the task bank, a list of door and floor ids); a locked door starts closed, the start floor is accessible, and every meeting room, pickup, recipient and task-giving coworker must be reachable in time, so never put the way to open a lock behind that same lock",
  },
  {
    format: VARIANTS_FORMAT,
    label: "Variants",
    group: "config",
    depends: [
      FLOOR,
      "9to5-setup",
      "9to5-furnishing-layout",
      "9to5-player-schedule-setup",
      "9to5-gameplay-rules",
      "9to5-building-finishes",
      "9to5-access",
    ],
    about:
      "the ways to play the scenario: who the player is, the intro popup text (background, level, role, goal), where the day starts and which configs it uses",
  },
];

/**
 * The formats whose ids or keys each format names, for the editor's "Go to" buttons and the help
 * diagram. Narrower than {@link FormatInfo.depends}, which is what an AI needs to read.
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
  "9to5-access": [FLOOR],
  [VARIANTS_FORMAT]: [
    FLOOR,
    "9to5-setup",
    "9to5-furnishing-layout",
    "9to5-player-schedule-setup",
    "9to5-gameplay-rules",
    "9to5-building-finishes",
    "9to5-access",
  ],
};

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

/**
 * Short tab names for files: the format's label, or the file's base name when the format is
 * unknown. Two files of one format (two layouts) keep their base names after the label.
 */
export function tabLabels(
  names: readonly string[],
  formatOfFile: (name: string) => string | undefined,
): Map<string, string> {
  const base = (n: string): string => (n.split("/").pop() ?? n).replace(/\.(json|scnr)$/, "");
  const label = (n: string): string => {
    const f = formatOfFile(n);
    return (f ? infoOf(f)?.label : undefined) ?? base(n);
  };
  const counts = new Map<string, number>();
  for (const n of names) counts.set(label(n), (counts.get(label(n)) ?? 0) + 1);
  return new Map(
    names.map((n) => [n, (counts.get(label(n)) ?? 0) > 1 ? `${label(n)}: ${base(n)}` : label(n)]),
  );
}
