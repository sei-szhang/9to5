import type { PersonLookInput, Rng } from "../../core";
import type { Answers, Cell, Levels, MinigameType, Placement } from "./types";

/** The longest a game lasts, and the limit of a level that sets none (SCR-810). */
export const GAME_SECONDS = 30;
/** Share of the time limit within which speed costs nothing. */
const FULL_SPEED = 0.5;
/** Score a stapler press that misses takes off. */
const MISS_COST = 0.1;

/**
 * The score that scales PP (SCR-810): how right the answer is, less for slowness. Full marks in the
 * first half of the time limit, then falling evenly to half of them at its end.
 */
export function gameScore(quality: number, used: number): number {
  const late = Math.max(0, Math.min(1, used) - FULL_SPEED);
  return Math.round(quality * (1 - late) * 100) / 100;
}

/** Side of the Cable Connect grid, unless a level sets its own. */
const CABLE_SIZE = 5;
/** Presses a Stapler Timing game allows, unless a level sets its own. */
const STAPLER_PRESSES = 6;
/** Hits that win Stapler Timing, unless a level sets its own. */
const STAPLER_HITS = 3;
/** Wrong words Spot the Typo scores: typos marked after that many count for nothing. */
const TYPO_MISSES = 3;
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

type Npcs = readonly {
  readonly id: string;
  readonly name: string;
  readonly person?: PersonLookInput | undefined;
}[];

/** How many pairs a level has. */
export const memoryPairs = (level: Levels["meeting-memory"]): number =>
  level.people?.length ?? level.pairs ?? 4;

/** The faces of a level: the ones it names (SCR-711), else NPCs drawn by chance. */
export function memoryFaces(
  level: Levels["meeting-memory"],
  npcs: Npcs,
  rng: Rng,
): (MemoryCard | undefined)[] {
  const card = (p: Npcs[number] | undefined): MemoryCard | undefined =>
    p && { label: p.name.split(" ")[0] ?? p.name, look: p.person };
  return (
    level.people?.map((face) =>
      "name" in face
        ? { label: face.name, look: face.person }
        : card(npcs.find((p) => p.id === face.personId)),
    ) ??
    shuffledOrder(npcs.length, rng)
      .slice(0, memoryPairs(level))
      .map((i) => card(npcs[i]))
  );
}

/** What is wrong with the faces a level names, if anything. */
export function memoryFacesProblem(
  level: Levels["meeting-memory"],
  npcs: Npcs,
): string | undefined {
  const faces = level.people ?? [];
  const lost = faces.find((f) => "personId" in f && !npcs.some((p) => p.id === f.personId));
  if (lost && "personId" in lost) return `Unknown person "${lost.personId}".`;
  if (level.pairs !== undefined && level.people && level.pairs !== level.people.length)
    return "Name as many faces as there are pairs.";
  const names = faces.map((f) =>
    "name" in f ? f.name : npcs.find((p) => p.id === f.personId)?.name.split(" ")[0],
  );
  return new Set(names).size === names.length ? undefined : "Two faces have the same name.";
}

// --- Cable Connect ---------------------------------------------------------------------

/** The side of a level's grid. */
export const cableSize = (level: Levels["cable-connect"]): number => level.size ?? CABLE_SIZE;

/** Whether `path` is a cable between the two ends: on the grid, step by step, no cell twice. */
export function isCable(
  path: readonly Cell[],
  ends: readonly [Cell, Cell],
  level?: Levels["cable-connect"],
): boolean {
  const first = path[0];
  const last = path[path.length - 1];
  if (!first || !last || path.length < 2) return false;
  const [a, b] = ends;
  if (!(same(first, a) && same(last, b)) && !(same(first, b) && same(last, a))) return false;
  if (new Set(path.map(key)).size !== path.length) return false;
  const size = level ? cableSize(level) : CABLE_SIZE;
  return path.every((c, i) => {
    const on = c.every((v) => v >= 0 && v < size) && !level?.walls?.some((w) => same(w, c));
    const prev = path[i - 1];
    return on && (!prev || adjacent(prev, c));
  });
}

const STEPS = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
] as const;

/** Cables for every pair that cross nowhere, or undefined when the level has none. */
export function solveCables(level: Levels["cable-connect"]): Cell[][] | undefined {
  const { pairs } = level;
  const size = cableSize(level);
  const used = new Set([...pairs.flat(), ...(level.walls ?? [])].map(key));
  const paths: Cell[][] = [];
  let budget = 400_000; // bounds a hopeless level
  const neighbours = (at: Cell): Cell[] =>
    STEPS.map(([dr, dc]): Cell => [at[0] + dr, at[1] + dc]).filter((c) =>
      c.every((v) => v >= 0 && v < size),
    );
  /** Whether free cells still lead from one end to the other: cuts off dead branches early. */
  const reaches = (from: Cell, to: Cell): boolean => {
    const seen = new Set([key(from)]);
    const queue: Cell[] = [from];
    for (let at = queue.pop(); at; at = queue.pop())
      for (const next of neighbours(at)) {
        if (same(next, to)) return true;
        if (used.has(key(next)) || seen.has(key(next))) continue;
        seen.add(key(next));
        queue.push(next);
      }
    return false;
  };
  const lay = (i: number): boolean => {
    const pair = pairs[i];
    if (!pair) return true;
    const [from, to] = pair;
    const path: Cell[] = [from];
    const step = (at: Cell): boolean => {
      if ((budget -= 1) < 0) return false;
      if (!reaches(at, to) || !pairs.slice(i + 1).every(([a, b]) => reaches(a, b))) return false;
      for (const next of neighbours(at)) {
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
function goodCables(level: Levels["cable-connect"], paths: Answers["cable-connect"]): number {
  const { pairs } = level;
  return pairs.filter((pair, i) => {
    const path = paths[i] ?? [];
    if (!isCable(path, pair, level)) return false;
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
  walls: readonly Cell[] = [],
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
  const taken =
    paths.some((p, j) => j !== pair && p.some((d) => same(d, c))) || walls.some((w) => same(w, c));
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

/** Every choice of `pick` cell indices that adds up to the target. */
export function sumChoices(
  round: Levels["spreadsheet-sum"]["rounds"][number],
  pick = 2,
): number[][] {
  const out: number[][] = [];
  const add = (from: number, chosen: number[], sum: number): void => {
    if (chosen.length === pick) {
      if (sum === round.target) out.push(chosen);
      return;
    }
    for (let i = from; i < round.cells.length; i += 1)
      add(i + 1, [...chosen, i], sum + (round.cells[i] ?? 0));
  };
  add(0, [], 0);
  return out;
}

// --- Stapler Timing ------------------------------------------------------------------------

/** The hits, presses and seconds of a level. */
export function staplerTargets(level: Levels["stapler-timing"]): {
  readonly hits: number;
  readonly presses: number;
  readonly seconds: number;
} {
  return {
    hits: level.hits ?? STAPLER_HITS,
    presses: level.presses ?? STAPLER_PRESSES,
    seconds: level.seconds ?? GAME_SECONDS,
  };
}

/** The width of the green zone after `hits` hits (share of the bar), much wider after help. */
export function staplerZone(level: Levels["stapler-timing"], helped: boolean, hits = 0): number {
  const width = level.zoneWidth * (level.shrink ?? 1) ** hits;
  return helped ? Math.min(0.8, width * 2.5) : width;
}

/** The middle of the green zone after `t` seconds. */
export function staplerCenter(level: Levels["stapler-timing"], t: number): number {
  const turn = (2 * Math.PI * t) / (level.swingSeconds ?? 4);
  return 0.5 + (level.zoneSwing ?? 0) * Math.sin(turn);
}

/** The marker's position after `t` seconds: it sweeps there and back, unevenly with `surge`. */
export function staplerMarker(level: Levels["stapler-timing"], t: number): number {
  // Two beats per sweep there and back; the factor keeps the marker from ever running backwards.
  const beat = level.sweepSeconds * 2 * 0.37;
  const uneven = t + ((level.surge ?? 0) * beat * Math.sin((2 * Math.PI * t) / beat)) / 7;
  const phase = (uneven / level.sweepSeconds) % 2;
  return phase <= 1 ? phase : 2 - phase;
}

/** Each press judged in order, since a shrinking zone depends on the hits before it. */
export function staplerPresses(
  level: Levels["stapler-timing"],
  helped: boolean,
  times: readonly number[],
): { readonly at: number; readonly hit: boolean }[] {
  let hits = 0;
  return times.slice(0, staplerTargets(level).presses).map((t) => {
    const at = staplerMarker(level, t);
    const half = staplerZone(level, helped, hits) / 2;
    const hit = Math.abs(at - staplerCenter(level, t)) <= half;
    if (hit) hits += 1;
    return { at, hit };
  });
}

/**
 * The misses still allowed after these presses, counting the one that loses: at 0 the level cannot
 * be won any more.
 */
export function staplerHearts(
  level: Levels["stapler-timing"],
  presses: readonly { readonly hit: boolean }[],
): number {
  const { hits, presses: most } = staplerTargets(level);
  return Math.max(0, most - hits + 1 - presses.filter((p) => !p.hit).length);
}

/** Press times that hit every time: what a perfect player would do. */
function solveStapler(level: Levels["stapler-timing"]): number[] {
  const { hits, seconds } = staplerTargets(level);
  const times: number[] = [];
  for (let t = 0.3; t < seconds && times.length < hits; t += 0.02) {
    const at = staplerMarker(level, t);
    // Well inside the zone, not on its edge.
    if (Math.abs(at - staplerCenter(level, t)) > staplerZone(level, false, times.length) / 4)
      continue;
    times.push(t);
    t += 0.4;
  }
  return times;
}

// --- Coffee Run ----------------------------------------------------------------------------

/** An obstacle: the lanes it blocks and the second it reaches the cup. */
export interface Obstacle {
  readonly index: number;
  readonly lanes: readonly number[];
  readonly at: number;
}

/** The obstacles in the hallway by arrival second; help leaves only the last one. */
export function coffeeObstacles(level: Levels["coffee-run"], helped: boolean): Obstacle[] {
  const gap = level.seconds / level.obstacles.length;
  const all = level.obstacles.map((o, index) => ({
    index,
    lanes: typeof o === "number" ? [o] : o,
    at: gap * (index + 1),
  }));
  return helped ? all.slice(-1) : all;
}

/** The most a walk that ends in a spill scores: the last obstacle arrives as the walk ends. */
const SPILL_MOST = 0.95;

/** The obstacle that spilled the cup, if any: the first one met in the cup's lane. */
function coffeeSpill(
  level: Levels["coffee-run"],
  lanes: Answers["coffee-run"],
  helped: boolean,
): Obstacle | undefined {
  return coffeeObstacles(level, helped).find((o) =>
    o.lanes.includes(lanes[o.index] ?? o.lanes[0] ?? 0),
  );
}

/** Seconds a player needs to move one lane over. */
const LANE_SECONDS = 0.25;

/** A lane to be in as each obstacle arrives, moving no faster than a player can; else undefined. */
function solveCoffee(level: Levels["coffee-run"]): number[] | undefined {
  const obstacles = coffeeObstacles(level, false);
  const reach = Math.floor(level.seconds / obstacles.length / LANE_SECONDS);
  const dead = new Set<string>();
  const walk = (i: number, lane: number): number[] | undefined => {
    const o = obstacles[i];
    if (!o) return [];
    if (dead.has(`${String(i)},${String(lane)}`)) return undefined;
    for (const next of [lane, lane - 1, lane + 1, lane - 2, lane + 2]) {
      if (next < 0 || next > 2 || Math.abs(next - lane) > reach || o.lanes.includes(next)) continue;
      const rest = walk(i + 1, next);
      if (rest) return [next, ...rest];
    }
    dead.add(`${String(i)},${String(lane)}`);
    return undefined;
  };
  return walk(0, 1);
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
  /** For a game with tries to waste: the share of the score its misses leave. */
  readonly care?: (level: Levels[T], answer: Answers[T], helped: boolean) => number;
}

/** The rules of every minigame besides Sudoku. */
export const GAMES: { readonly [T in MinigameType]: GameRules<T> } = {
  "inbox-sort": {
    label: "Inbox Sort",
    instruction: "File each email as Urgent or Later.",
    helpEffect: `Files the next ${String(INBOX_HELPED)} emails for you.`,
    check: () => undefined,
    solve: (l) => l.emails.map((e) => e.urgent),
    score: (l, a) => l.emails.filter((e, i) => a[i] === e.urgent).length / l.emails.length,
  },
  "cable-connect": {
    label: "Cable Connect",
    instruction: "Join matching ports. No crossing.",
    helpEffect: "Lays all the cables but one.",
    check: (l) => {
      const ends = l.pairs.flat();
      if (new Set(ends.map(key)).size !== ends.length) return "Two ports share a cell.";
      const cells = [...ends, ...(l.walls ?? [])];
      if (cells.some((c) => c.some((v) => v >= cableSize(l))))
        return "A port or wall is off the grid.";
      if (l.walls?.some((w) => ends.some((e) => same(e, w)))) return "A wall covers a port.";
      return solveCables(l) ? undefined : "The cables cannot be laid without crossing.";
    },
    solve: (l) => solveCables(l) ?? [],
    score: (l, a) => goodCables(l, a) / l.pairs.length,
  },
  "stapler-timing": {
    label: "Stapler Timing",
    instruction: "Staple when the marker is in the green.",
    helpEffect: "Makes the green zone much wider.",
    check: (l) => {
      const { hits, presses } = staplerTargets(l);
      if (hits > presses) return "More hits are needed than there are presses.";
      if (l.zoneWidth / 2 + (l.zoneSwing ?? 0) > 0.5) return "The zone leaves the bar.";
      return solveStapler(l).length === hits ? undefined : "There is not enough time to hit.";
    },
    solve: (l) => solveStapler(l),
    score: (l, a, helped) => {
      const { hits } = staplerTargets(l);
      const good = staplerPresses(l, helped, a).filter((p) => p.hit).length;
      return Math.min(hits, good) / hits;
    },
    care: (l, a, helped) => {
      const misses = staplerPresses(l, helped, a).filter((p) => !p.hit).length;
      return Math.max(0, 1 - misses * MISS_COST);
    },
  },
  "spreadsheet-sum": {
    label: "Spreadsheet Sum",
    instruction: "Pick the cells that add up to the target.",
    helpEffect: "Greys out the wrong cells.",
    check: (l) =>
      l.rounds.every((r) => sumChoices(r, l.pick).length === 1)
        ? undefined
        : "Each round needs exactly one choice of cells that adds up to its target.",
    solve: (l) => l.rounds.map((r) => sumChoices(r, l.pick)[0] ?? []),
    score: (l, a) =>
      l.rounds.filter((r, i) => {
        const chosen = [...(a[i] ?? [])].sort((x, y) => x - y).join();
        return sumChoices(r, l.pick).some((c) => c.join() === chosen);
      }).length / l.rounds.length,
  },
  "meeting-memory": {
    label: "Meeting Memory",
    instruction: "Match the pairs of faces.",
    helpEffect: "Shows every card for 2 seconds.",
    check: () => undefined,
    solve: (l) => memoryPairs(l),
    score: (l, a) => Math.max(0, Math.min(memoryPairs(l), a)) / memoryPairs(l),
  },
  "copier-jam": {
    label: "Copier Jam",
    instruction: "Slide the sheets into order, 1 to 8.",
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
    instruction: "Dodge the boxes. One spill ends it.",
    helpEffect: "Clears all but one obstacle.",
    check: (l) => {
      const wide = l.obstacles.some((o) => typeof o !== "number" && new Set(o).size !== 2);
      if (wide) return "A wide obstacle blocks two different lanes.";
      return solveCoffee(l) ? undefined : "The obstacles come too fast to be dodged.";
    },
    solve: (l) => solveCoffee(l) ?? [],
    // The first spill ends the walk: the score is the share of it survived.
    score: (l, a, helped) => {
      const spill = coffeeSpill(l, a, helped);
      return spill ? Math.min(SPILL_MOST, spill.at / l.seconds) : 1;
    },
  },
  "spot-the-typo": {
    label: "Spot the Typo",
    instruction: "Mark every typo, then Submit.",
    helpEffect: "Highlights all the typos but one.",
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
    instruction: "Fit every meeting into the day.",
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
