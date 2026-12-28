import type { PersonLookInput } from "../../core";

/** The minigames besides Sudoku (SCR-500). */
export const MINIGAME_TYPES = [
  "inbox-sort",
  "cable-connect",
  "stapler-timing",
  "spreadsheet-sum",
  "meeting-memory",
  "copier-jam",
  "coffee-run",
  "spot-the-typo",
  "calendar-tetris",
] as const;

/** A minigame's game type string. */
export type MinigameType = (typeof MINIGAME_TYPES)[number];

/** A grid cell as [row, column]. */
export type Cell = readonly [number, number];

interface Level {
  readonly id: string;
  readonly difficulty: "easy" | "medium" | "hard" | "extreme";
  /** Time limit (SCR-760); a level without one is untimed unless its game always has a clock. */
  readonly seconds?: number | undefined;
}

/** A face of Meeting Memory: someone in the people bank, or a person made up for the level. */
export type MemoryFace =
  | { readonly personId: string }
  | { readonly name: string; readonly person?: PersonLookInput | undefined };

/** One level of each minigame, as its bank lists it. */
export interface Levels {
  "inbox-sort": Level & {
    readonly secondsPerEmail: number;
    readonly emails: readonly { readonly subject: string; readonly urgent: boolean }[];
  };
  "cable-connect": Level & {
    /** Side of the grid, 5 when left out. */
    readonly size?: number | undefined;
    readonly pairs: readonly (readonly [Cell, Cell])[];
    /** Cells no cable may cross. */
    readonly walls?: readonly Cell[] | undefined;
  };
  "stapler-timing": Level & {
    readonly zoneWidth: number;
    readonly sweepSeconds: number;
    readonly hits?: number | undefined;
    readonly presses?: number | undefined;
    /** How far the green zone travels to each side of the middle (share of the bar). */
    readonly zoneSwing?: number | undefined;
    readonly swingSeconds?: number | undefined;
    /** The zone's width is multiplied by this after every hit. */
    readonly shrink?: number | undefined;
    /** How much the marker speeds up and slows down, 0 (even) to 0.6. */
    readonly surge?: number | undefined;
  };
  "spreadsheet-sum": Level & {
    /** Cells to pick each round, 2 when left out. */
    readonly pick?: number | undefined;
    readonly rounds: readonly { readonly cells: readonly number[]; readonly target: number }[];
  };
  "meeting-memory": Level & {
    readonly seconds: number;
    /** Pairs to find, 4 when left out (or as many as `people` names). */
    readonly pairs?: number | undefined;
    /** Seconds every card is shown before the clock starts. */
    readonly preview?: number | undefined;
    /** After this many misses, two face-down cards change places. */
    readonly swapEvery?: number | undefined;
    /** The faces to match (SCR-711); left out, they are drawn from the world's NPCs. */
    readonly people?: readonly MemoryFace[] | undefined;
  };
  "copier-jam": Level & { readonly tiles: readonly number[] };
  "coffee-run": Level & {
    readonly seconds: number;
    /** For each obstacle, the lane it is in, or the two lanes it blocks. */
    readonly obstacles: readonly (number | readonly number[])[];
    /** Seconds an obstacle is in sight before it arrives, 1.8 when left out. */
    readonly sight?: number | undefined;
  };
  "spot-the-typo": Level & { readonly memo: string; readonly typos: readonly string[] };
  "calendar-tetris": Level & {
    readonly rows: number;
    readonly columns: number;
    readonly busy: readonly Cell[];
    readonly blocks: readonly { readonly label: string; readonly cells: readonly Cell[] }[];
  };
}

/** A meeting block placed with its cell (0, 0) at (row, column). */
export interface Placement {
  readonly block: number;
  readonly row: number;
  readonly column: number;
}

/** What the player did, per game. */
export interface Answers {
  /** For each email, in order: true filed as urgent, false as later, null missed. */
  "inbox-sort": readonly (boolean | null)[];
  /** For each pair, the cells of its cable from one end to the other (empty: not laid). */
  "cable-connect": readonly (readonly Cell[])[];
  /** Seconds on the game's clock at each press. */
  "stapler-timing": readonly number[];
  /** For each round, the picked cell indices. */
  "spreadsheet-sum": readonly (readonly number[])[];
  /** Number of pairs matched. */
  "meeting-memory": number;
  /** Positions (0 to 8) of the tiles slid, in order. */
  "copier-jam": readonly number[];
  /** The cup's lane (0 to 2) as each obstacle arrived. */
  "coffee-run": readonly number[];
  /** Indices of the memo words clicked. */
  "spot-the-typo": readonly number[];
  "calendar-tetris": readonly Placement[];
}
