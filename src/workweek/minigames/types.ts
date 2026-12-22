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
  readonly difficulty: "easy" | "medium" | "hard";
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
  "cable-connect": Level & { readonly pairs: readonly (readonly [Cell, Cell])[] };
  "stapler-timing": Level & { readonly zoneWidth: number; readonly sweepSeconds: number };
  "spreadsheet-sum": Level & {
    readonly rounds: readonly { readonly cells: readonly number[]; readonly target: number }[];
  };
  "meeting-memory": Level & {
    readonly seconds: number;
    /** The four faces to match (SCR-711); left out, they are drawn from the scenario's coworkers. */
    readonly people?: readonly MemoryFace[] | undefined;
  };
  "copier-jam": Level & { readonly tiles: readonly number[] };
  "coffee-run": Level & { readonly seconds: number; readonly obstacles: readonly number[] };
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
  /** Marker position (0 to 1) at each press. */
  "stapler-timing": readonly number[];
  /** For each round, the two picked cell indices. */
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
