import type { PersonLookInput, Rng } from "../../core";
import type { Answers, Cell, Levels, MinigameType, Placement } from "./types";

/** Side of the Cable Connect grid. */
export const CABLE_SIZE = 5;
/** Presses a Stapler Timing game allows. */
export const STAPLER_PRESSES = 6;
/** Hits that win Stapler Timing. */
export const STAPLER_HITS = 3;
/** Seconds a Stapler Timing game lasts. */
export const STAPLER_SECONDS = 30;
/** Wrong words Spot the Typo scores: typos marked after that many count for nothing. */
export const TYPO_MISSES = 3;
/** Emails Inbox Sort's help files for the player. */
export const INBOX_HELPED = 6;

const key = (c: Cell): string => `${String(c[0])},${String(c[1])}`;
const same = (a: Cell, b: Cell): boolean => a[0] === b[0] && a[1] === b[1];
const adjacent = (a: Cell, b: Cell): boolean => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;

/** A seeded order of 0 … n-1. */
export function shuffledOrder(n: number, rng: Rng): number[] {
  const out = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i -= 1) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j] ?? 0, out[i] ?? 0];
  }
  return out;
}

// --- Meeting Memory --------------------------------------------------------------------

/** A face as Meeting Memory shows it: the name under it and how the person looks. */
export interface MemoryCard {
  readonly label: string;
  readonly look: PersonLookInput | undefined;
}

type Coworkers = readonly {
  readonly id: string;
  readonly name: string;
  readonly person?: PersonLookInput | undefined;
}[];

/** The four faces of a level: the ones it names (SCR-711), else four of the coworkers drawn. */
export function memoryFaces(
  level: Levels["meeting-memory"],
  coworkers: Coworkers,
  rng: Rng,
): (MemoryCard | undefined)[] {
  const card = (p: Coworkers[number] | undefined): MemoryCard | undefined =>
    p && { label: p.name.split(" ")[0] ?? p.name, look: p.person };
  return (
    level.people?.map((face) =>
      "name" in face
        ? { label: face.name, look: face.person }
        : card(coworkers.find((p) => p.id === face.personId)),
    ) ??
    shuffledOrder(coworkers.length, rng)
      .slice(0, 4)
      .map((i) => card(coworkers[i]))
  );
}

/** What is wrong with the faces a level names, if anything. */
export function memoryFacesProblem(
  level: Levels["meeting-memory"],
  coworkers: Coworkers,
): string | undefined {
  const faces = level.people ?? [];
  const lost = faces.find((f) => "personId" in f && !coworkers.some((p) => p.id === f.personId));
  if (lost && "personId" in lost) return `Unknown person "${lost.personId}".`;
  const names = faces.map((f) =>
    "name" in f ? f.name : coworkers.find((p) => p.id === f.personId)?.name.split(" ")[0],
  );
  return new Set(names).size === names.length ? undefined : "Two faces have the same name.";
}

// --- Cable Connect ---------------------------------------------------------------------

/** Whether `path` is a cable between the two ends: on the grid, step by step, no cell twice. */
export function isCable(path: readonly Cell[], ends: readonly [Cell, Cell]): boolean {
  const first = path[0];
  const last = path[path.length - 1];
  if (!first || !last || path.length < 2) return false;
  const [a, b] = ends;
  if (!(same(first, a) && same(last, b)) && !(same(first, b) && same(last, a))) return false;
  if (new Set(path.map(key)).size !== path.length) return false;
  return path.every((c, i) => {
    const on = c.every((v) => v >= 0 && v < CABLE_SIZE);
    const prev = path[i - 1];
    return on && (!prev || adjacent(prev, c));
  });
}

/** Cables for every pair that cross nowhere, or undefined when the level has none. */
export function solveCables(pairs: Levels["cable-connect"]["pairs"]): Cell[][] | undefined {
  const used = new Set(pairs.flat().map(key));
  const paths: Cell[][] = [];
  let budget = 400_000; // bounds a hopeless level; a 5×5 grid needs far less
  const lay = (i: number): boolean => {
    const pair = pairs[i];
    if (!pair) return true;
    const [from, to] = pair;
    const path: Cell[] = [from];
    const step = (at: Cell): boolean => {
      if ((budget -= 1) < 0) return false;
      for (const [dr, dc] of [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ] as const) {
        const next: Cell = [at[0] + dr, at[1] + dc];
        if (next.some((v) => v < 0 || v >= CABLE_SIZE)) continue;
        if (same(next, to)) {
          paths[i] = [...path, next];
          if (lay(i + 1)) return true;
          continue;
        }
        if (used.has(key(next))) continue;
        used.add(key(next));
        path.push(next);
        if (step(next)) return true;
        path.pop();
        used.delete(key(next));
      }
      return false;
    };
    return step(from);
  };
  return lay(0) ? paths : undefined;
}

/** Cables that are complete and share no cell with another pair's cable or ends. */
export function goodCables(
  pairs: Levels["cable-connect"]["pairs"],
  paths: Answers["cable-connect"],
): number {
  return pairs.filter((pair, i) => {
    const path = paths[i] ?? [];
    if (!isCable(path, pair)) return false;
    const others = new Set([
      ...pairs.flatMap((p, j) => (j === i ? [] : p.map(key))),
      ...paths.flatMap((p, j) => (j === i ? [] : p.map(key))),
    ]);
    return path.every((c) => !others.has(key(c)));
  }).length;
}

const portOf = (pairs: Levels["cable-connect"]["pairs"], c: Cell): number =>
  pairs.findIndex((p) => p.some((e) => same(e, c)));

/** The cables drawn so far and the pair being drawn (-1: none). */
export interface CableDraft {
  readonly paths: readonly (readonly Cell[])[];
  readonly pair: number;
}

/**
 * The draft after the player reaches cell `c`: going back shortens the cable, a free neighbor
 * lengthens it, and (with `start`, a fresh touch) a port begins its pair's cable anew.
 */
export function drawCable(
  pairs: Levels["cable-connect"]["pairs"],
  { paths, pair }: CableDraft,
  c: Cell,
  start: boolean,
): CableDraft {
  const port = portOf(pairs, c);
  const path = paths[pair] ?? [];
  const last = path[path.length - 1];
  const replace = (i: number, next: readonly Cell[]): CableDraft => ({
    paths: paths.map((p, j) => (j === i ? next : p)),
    pair: i,
  });
  const inPath = path.findIndex((d) => same(d, c));
  if (inPath >= 0) return replace(pair, path.slice(0, inPath + 1));
  const complete = path.length > 1 && !!last && portOf(pairs, last) === pair;
  const taken = paths.some((p, j) => j !== pair && p.some((d) => same(d, c)));
  if (last && adjacent(last, c) && !complete && !taken && (port === -1 || port === pair))
    return replace(pair, [...path, c]);
  return start && port >= 0 ? replace(port, [c]) : { paths, pair };
}

// --- Copier Jam (3×3 slide puzzle, 0 is the gap) ------------------------------------------

const SOLVED = "123456780";

/** The board after sliding the tile at `at` into the gap; unchanged when it is not next to it. */
export function slide(tiles: readonly number[], at: number): number[] {
  const gap = tiles.indexOf(0);
  const near =
    Math.abs(Math.floor(at / 3) - Math.floor(gap / 3)) + Math.abs((at % 3) - (gap % 3)) === 1;
  const next = [...tiles];
  if (near) [next[gap], next[at]] = [next[at] ?? 0, 0];
  return next;
}

/** Whether the tiles are in order with the gap last. */
export const tilesSolved = (tiles: readonly number[]): boolean => tiles.join("") === SOLVED;

/** The shortest moves (tile positions) to solve a board; undefined when there is none. */
export function solveSlide(tiles: readonly number[]): number[] | undefined {
  const start = tiles.join("");
  const from = new Map<string, { prev: string; move: number } | undefined>([[start, undefined]]);
  let frontier = [start];
  while (frontier.length > 0 && !from.has(SOLVED)) {
    const next: string[] = [];
    for (const state of frontier) {
      const board = Array.from(state, Number);
      const gap = board.indexOf(0);
      for (const at of [gap - 3, gap + 3, gap - 1, gap + 1]) {
        if (at < 0 || at > 8) continue;
        const after = slide(board, at).join("");
        if (after === state || from.has(after)) continue;
        from.set(after, { prev: state, move: at });
        next.push(after);
      }
    }
    frontier = next;
  }
  if (!from.has(SOLVED)) return undefined;
  const moves: number[] = [];
  for (let s = from.get(SOLVED); s; s = from.get(s.prev)) moves.unshift(s.move);
  return moves;
}

// --- Spot the Typo -------------------------------------------------------------------------

/** The memo split at spaces, the words the player can click. */
export const memoWords = (memo: string): string[] => memo.split(/\s+/).filter(Boolean);

const bare = (w: string): string => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

/** Indices of the words that are typos. */
export function typoIndices(level: Levels["spot-the-typo"]): number[] {
  return memoWords(level.memo).flatMap((w, i) => (level.typos.includes(bare(w)) ? [i] : []));
}

// --- Spreadsheet Sum -----------------------------------------------------------------------

/** Every pair of cell indices that adds up to the target. */
export function sumPairs(round: Levels["spreadsheet-sum"]["rounds"][number]): number[][] {
  return round.cells.flatMap((a, i) =>
    round.cells.flatMap((b, j) => (j > i && a + b === round.target ? [[i, j]] : [])),
  );
}

// --- Stapler Timing ------------------------------------------------------------------------

/** The width of the green zone (share of the bar), wider after help; it sits in the middle. */
export function staplerZone(level: Levels["stapler-timing"], helped: boolean): number {
  return helped ? Math.min(0.8, level.zoneWidth * 2.5) : level.zoneWidth;
}

/** Whether a press at marker position `at` staples. */
export function staplerHit(level: Levels["stapler-timing"], helped: boolean, at: number): boolean {
  return Math.abs(at - 0.5) <= staplerZone(level, helped) / 2;
}

/** The marker's position after `t` seconds: it sweeps there and back. */
export function staplerMarker(level: Levels["stapler-timing"], t: number): number {
  const phase = (t / level.sweepSeconds) % 2;
  return phase <= 1 ? phase : 2 - phase;
}

// --- Coffee Run ----------------------------------------------------------------------------

/** The obstacles in the hallway, by lane and arrival second; help leaves only the last one. */
export function coffeeObstacles(
  level: Levels["coffee-run"],
  helped: boolean,
): { readonly index: number; readonly lane: number; readonly at: number }[] {
  const gap = level.seconds / level.obstacles.length;
  const all = level.obstacles.map((lane, index) => ({ index, lane, at: gap * (index + 1) }));
  return helped ? all.slice(-1) : all;
}

// --- Calendar Tetris -----------------------------------------------------------------------

/** Whether a block fits at (row, column) given the busy and already covered cells. */
export function blockFits(
  level: Levels["calendar-tetris"],
  placed: readonly Placement[],
  next: Placement,
): boolean {
  const taken = new Set(level.busy.map(key));
  for (const p of placed)
    for (const [r, c] of level.blocks[p.block]?.cells ?? [])
      taken.add(key([p.row + r, p.column + c]));
  const block = level.blocks[next.block];
  return (
    !!block &&
    block.cells.every(([r, c]) => {
      const row = next.row + r;
      const column = next.column + c;
      const on = row >= 0 && column >= 0 && row < level.rows && column < level.columns;
      return on && !taken.has(key([row, column]));
    })
  );
}

/** A place for every block without overlaps, or undefined when the level has none. */
export function solveCalendar(level: Levels["calendar-tetris"]): Placement[] | undefined {
  const out: Placement[] = [];
  const place = (block: number): boolean => {
    if (block >= level.blocks.length) return true;
    for (let row = -5; row < level.rows; row += 1)
      for (let column = -5; column < level.columns; column += 1) {
        const p = { block, row, column };
        if (!blockFits(level, out, p)) continue;
        out.push(p);
        if (place(block + 1)) return true;
        out.pop();
      }
    return false;
  };
  return place(0) ? out : undefined;
}

// --- The registry --------------------------------------------------------------------------

/** What the rest of the game needs to know about one minigame. */
export interface GameRules<T extends MinigameType> {
  readonly label: string;
  /** What the player does, shown above the game. */
  readonly instruction: string;
  /** What Help does, for its confirm dialog. */
  readonly helpEffect: string;
  /** Why a level cannot be played, or undefined when it can. */
  readonly check: (level: Levels[T]) => string | undefined;
  /** A winning answer (without help). */
  readonly solve: (level: Levels[T]) => Answers[T];
  /** How well an answer did, 0 to 1. */
  readonly score: (level: Levels[T], answer: Answers[T], helped: boolean) => number;
}

/** The rules of every minigame besides Sudoku. */
export const GAMES: { readonly [T in MinigameType]: GameRules<T> } = {
  "inbox-sort": {
    label: "Inbox Sort",
    instruction: "File each email as Urgent or Later before it reaches the end.",
    helpEffect: `Files the next ${String(INBOX_HELPED)} emails for you.`,
    check: () => undefined,
    solve: (l) => l.emails.map((e) => e.urgent),
    score: (l, a) => l.emails.filter((e, i) => a[i] === e.urgent).length / l.emails.length,
  },
  "cable-connect": {
    label: "Cable Connect",
    instruction: "Join each pair of same-colored ports without crossing, then press Submit.",
    helpEffect: "Lays two of the three cables.",
    check: (l) => {
      const ends = l.pairs.flat();
      if (new Set(ends.map(key)).size !== ends.length) return "Two ports share a cell.";
      return solveCables(l.pairs) ? undefined : "The cables cannot be laid without crossing.";
    },
    solve: (l) => solveCables(l.pairs) ?? [],
    score: (l, a) => goodCables(l.pairs, a) / l.pairs.length,
  },
  "stapler-timing": {
    label: "Stapler Timing",
    instruction: "Staple while the marker is in the green zone. Three hits win.",
    helpEffect: "Makes the green zone much wider.",
    check: () => undefined,
    solve: () => [0.5, 0.5, 0.5],
    score: (l, a, helped) =>
      Math.min(
        STAPLER_HITS,
        a.slice(0, STAPLER_PRESSES).filter((at) => staplerHit(l, helped, at)).length,
      ) / STAPLER_HITS,
  },
  "spreadsheet-sum": {
    label: "Spreadsheet Sum",
    instruction: "Pick the two cells that add up to the target.",
    helpEffect: "Greys out the wrong cells.",
    check: (l) =>
      l.rounds.every((r) => sumPairs(r).length === 1)
        ? undefined
        : "Each round needs exactly one pair of cells that adds up to its target.",
    solve: (l) => l.rounds.map((r) => sumPairs(r)[0] ?? []),
    score: (l, a) =>
      l.rounds.filter((r, i) => {
        const [x, y] = a[i] ?? [];
        return sumPairs(r).some(([p, q]) => (p === x && q === y) || (p === y && q === x));
      }).length / l.rounds.length,
  },
  "meeting-memory": {
    label: "Meeting Memory",
    instruction: "Flip two cards at a time and match the four pairs of coworkers.",
    helpEffect: "Shows every card for 2 seconds.",
    check: () => undefined,
    solve: () => 4,
    score: (_, a) => Math.max(0, Math.min(4, a)) / 4,
  },
  "copier-jam": {
    label: "Copier Jam",
    instruction: "Slide the sheets back into order, 1 to 8 with the gap last.",
    helpEffect: "Makes all but the last two moves.",
    check: (l) => {
      if ([...l.tiles].sort().join("") !== "012345678")
        return "The tiles must be 0 to 8, once each.";
      if (tilesSolved(l.tiles)) return "The puzzle is already solved.";
      return solveSlide(l.tiles) ? undefined : "This arrangement cannot be solved.";
    },
    solve: (l) => solveSlide(l.tiles) ?? [],
    score: (l, a) => (tilesSolved(a.reduce((t, at) => slide(t, at), [...l.tiles])) ? 1 : 0),
  },
  "coffee-run": {
    label: "Coffee Run",
    instruction: "Carry the coffee down the hallway and dodge what is in the way.",
    helpEffect: "Clears all but one obstacle.",
    check: () => undefined,
    solve: (l) => l.obstacles.map((lane) => (lane + 1) % 3),
    score: (l, a, helped) => {
      const hit = coffeeObstacles(l, helped).filter((o) => (a[o.index] ?? o.lane) === o.lane);
      return 1 - hit.length / l.obstacles.length;
    },
  },
  "spot-the-typo": {
    label: "Spot the Typo",
    instruction: "Mark the three typos in the memo, then press Submit.",
    helpEffect: "Highlights two of the typos.",
    check: (l) =>
      typoIndices(l).length === l.typos.length && new Set(l.typos).size === l.typos.length
        ? undefined
        : "Each typo must be one word that appears exactly once in the memo.",
    solve: (l) => typoIndices(l),
    score: (l, a) => {
      const typos = typoIndices(l);
      let misses = 0;
      let found = 0;
      for (const i of new Set(a)) {
        if (misses >= TYPO_MISSES) break;
        if (typos.includes(i)) found += 1;
        else misses += 1;
      }
      return found / typos.length;
    },
  },
  "calendar-tetris": {
    label: "Calendar Tetris",
    instruction: "Drag every meeting into the day without overlaps.",
    helpEffect: "Places all but one meeting.",
    check: (l) => (solveCalendar(l) ? undefined : "The meetings cannot all fit."),
    solve: (l) => solveCalendar(l) ?? [],
    score: (l, a) => {
      const placed: Placement[] = [];
      for (const p of a)
        if (!placed.some((q) => q.block === p.block) && blockFits(l, placed, p)) placed.push(p);
      return placed.length === l.blocks.length ? 1 : 0;
    },
  },
};
