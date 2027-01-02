// Writes the shared minigame levels (SCR-760) to src/workweek/minigames/levels/: 10 easy, 10
// medium and 10 hard per game, each harder than the one before. Deterministic; run it with
// `npm run levels` after changing it. test/workweek/minigame-levels.test.ts checks the result.
import { writeFileSync } from "node:fs";
import { format, resolveConfig } from "prettier";
import { EMAILS } from "./minigame-levels/emails.mjs";
import { MEMOS } from "./minigame-levels/memos.mjs";

const OUT = new URL("../src/workweek/minigames/levels/", import.meta.url);
const TIERS = ["easy", "medium", "hard"];

// --- Random numbers, one stream per level ------------------------------------------------------

function random(text) {
  let a = 2166136261;
  for (const c of text) a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  const shuffle = (list) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = int(0, i);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return { next, int, shuffle, pick: (list) => list[int(0, list.length - 1)] };
}

const cellsOf = (rows, columns) =>
  Array.from({ length: rows * columns }, (_, i) => [Math.floor(i / columns), i % columns]);
const key = ([r, c]) => `${r},${c}`;
const beside = (a, rows, columns) =>
  [
    [a[0] - 1, a[1]],
    [a[0] + 1, a[1]],
    [a[0], a[1] - 1],
    [a[0], a[1] + 1],
  ].filter(([r, c]) => r >= 0 && c >= 0 && r < rows && c < columns);

// --- Sudoku ------------------------------------------------------------------------------------

function solutions(board, boxRows, boxColumns, limit = 2) {
  const n = board.length;
  let found = 0;
  const free = (r, c, v) => {
    for (let i = 0; i < n; i += 1) if (board[r][i] === v || board[i][c] === v) return false;
    const br = r - (r % boxRows);
    const bc = c - (c % boxColumns);
    for (let i = br; i < br + boxRows; i += 1)
      for (let j = bc; j < bc + boxColumns; j += 1) if (board[i][j] === v) return false;
    return true;
  };
  const fill = (at) => {
    if (at === n * n) {
      found += 1;
      return;
    }
    const r = Math.floor(at / n);
    const c = at % n;
    if (board[r][c] !== 0) {
      fill(at + 1);
      return;
    }
    for (let v = 1; v <= n && found < limit; v += 1) {
      if (!free(r, c, v)) continue;
      board[r][c] = v;
      fill(at + 1);
      board[r][c] = 0;
    }
  };
  fill(0);
  return found;
}

function sudoku(n, blanks, rng) {
  const [boxRows, boxColumns] = n === 4 ? [2, 2] : [2, 3];
  // Shuffle rows inside their band, bands, columns inside their stack, stacks and digits.
  const lines = (band) =>
    rng
      .shuffle([...Array(n / band).keys()])
      .flatMap((b) => rng.shuffle([...Array(band).keys()]).map((i) => b * band + i));
  const rows = lines(boxRows);
  const columns = lines(boxColumns);
  const digits = rng.shuffle([...Array(n).keys()].map((i) => i + 1));
  const solution = rows.map((r) =>
    columns.map((c) => digits[(boxColumns * (r % boxRows) + Math.floor(r / boxRows) + c) % n]),
  );
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const givens = solution.map((row) => [...row]);
    let left = blanks;
    for (const [r, c] of rng.shuffle(cellsOf(n, n))) {
      if (left === 0) break;
      const was = givens[r][c];
      givens[r][c] = 0;
      if (solutions(givens, boxRows, boxColumns) === 1) left -= 1;
      else givens[r][c] = was;
    }
    if (left === 0) return { givens, solution };
  }
  throw new Error(`No ${n}x${n} Sudoku with ${blanks} blanks`);
}

// --- Cable Connect -------------------------------------------------------------------------------

/** Cables grown at random over the grid; their ends are the ports, so the level is solvable. */
function cables(size, pairs, walls, bends, rng) {
  for (let attempt = 0; attempt < 20000; attempt += 1) {
    const used = new Set();
    const paths = [];
    for (let p = 0; p < pairs; p += 1) {
      const free = cellsOf(size, size).filter((c) => !used.has(key(c)));
      if (free.length === 0) break;
      const path = [rng.pick(free)];
      used.add(key(path[0]));
      const length = rng.int(3, Math.floor((size * size) / pairs) + 2);
      while (path.length < length) {
        const last = path[path.length - 1];
        // A cable never touches itself, so no shortcut along it is on offer.
        const next = beside(last, size, size).filter(
          (c) =>
            !used.has(key(c)) &&
            beside(c, size, size).every(
              (d) => key(d) === key(last) || !path.some((q) => key(q) === key(d)),
            ),
        );
        if (next.length === 0) break;
        path.push(rng.pick(next));
        used.add(key(path[path.length - 1]));
      }
      if (path.length >= 3) paths.push(path);
    }
    if (paths.length !== pairs) continue;
    const detour = paths.reduce((sum, path) => {
      const [a, b] = [path[0], path[path.length - 1]];
      return sum + path.length - 1 - Math.abs(a[0] - b[0]) - Math.abs(a[1] - b[1]);
    }, 0);
    const spare = cellsOf(size, size).filter((c) => !used.has(key(c)));
    if (detour < bends || spare.length < walls) continue;
    return {
      ...(size === 5 ? {} : { size }),
      pairs: paths.map((path) => [path[0], path[path.length - 1]]),
      ...(walls === 0 ? {} : { walls: rng.shuffle(spare).slice(0, walls) }),
    };
  }
  throw new Error(`No ${size}x${size} cables with ${pairs} pairs`);
}

// --- Copier Jam ----------------------------------------------------------------------------------

/** Every board that can be solved, by the fewest moves it takes. */
function slideBoards() {
  const seen = new Set(["123456780"]);
  const byMoves = [["123456780"]];
  while (byMoves[byMoves.length - 1].length > 0) {
    const next = [];
    for (const state of byMoves[byMoves.length - 1]) {
      const gap = state.indexOf("0");
      for (const at of [gap - 3, gap + 3, gap - 1, gap + 1]) {
        const near =
          Math.abs(Math.floor(at / 3) - Math.floor(gap / 3)) + Math.abs((at % 3) - (gap % 3));
        if (at < 0 || at > 8 || near !== 1) continue;
        const board = [...state];
        [board[gap], board[at]] = [board[at], "0"];
        const after = board.join("");
        if (!seen.has(after)) {
          seen.add(after);
          next.push(after);
        }
      }
    }
    byMoves.push(next);
  }
  return byMoves;
}

// --- Calendar Tetris -----------------------------------------------------------------------------

const MEETINGS = [
  "Standup",
  "1:1",
  "Review",
  "Lunch",
  "Planning",
  "Demo",
  "Retro",
  "Sync",
  "Training",
  "Budget",
  "Interview",
  "Workshop",
  "Kickoff",
  "Check-in",
  "Offsite prep",
  "Town hall",
  "Design",
  "Hiring",
  "Client call",
  "Coffee chat",
  "Audit",
  "Forecast",
  "Onboarding",
  "Roadmap",
];

/** The day cut into meeting shapes at random; what is left over is already busy. */
function calendar(rows, columns, sizes, rng) {
  for (let attempt = 0; attempt < 20000; attempt += 1) {
    const used = new Set();
    const shapes = [];
    for (const size of sizes) {
      const start = rng.shuffle(cellsOf(rows, columns)).find((c) => !used.has(key(c)));
      if (!start) break;
      const shape = [start];
      used.add(key(start));
      while (shape.length < size) {
        const next = shape
          .flatMap((c) => beside(c, rows, columns))
          .filter((c) => !used.has(key(c)));
        if (next.length === 0) break;
        const chosen = rng.pick(next);
        shape.push(chosen);
        used.add(key(chosen));
      }
      if (shape.length !== size) break;
      const top = Math.min(...shape.map(([r]) => r));
      const left = Math.min(...shape.map(([, c]) => c));
      const cells = shape
        .map(([r, c]) => [r - top, c - left])
        .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      if (cells.some(([r, c]) => r > 3 || c > 3)) break;
      shapes.push(cells);
    }
    if (shapes.length !== sizes.length) continue;
    const labels = rng.shuffle(MEETINGS);
    return {
      rows,
      columns,
      busy: cellsOf(rows, columns).filter((c) => !used.has(key(c))),
      blocks: shapes.map((cells, i) => ({ label: labels[i], cells })),
    };
  }
  throw new Error(`No ${rows}x${columns} calendar with blocks ${sizes.join()}`);
}

// --- Spreadsheet Sum -----------------------------------------------------------------------------

function choices(cells, target, pick, from = 0) {
  if (pick === 0) return target === 0 ? 1 : 0;
  let found = 0;
  for (let i = from; i <= cells.length - pick; i += 1)
    found += choices(cells, target - cells[i], pick - 1, i + 1);
  return found;
}

/** A round with exactly one answer. Near misses are planted so that the sum has to be read. */
function sumRound(count, pick, max, rng) {
  for (let attempt = 0; attempt < 5000; attempt += 1) {
    const cells = [];
    while (cells.length < count) {
      const v = rng.int(Math.floor(max / 10), max);
      if (!cells.includes(v)) cells.push(v);
    }
    const target = rng
      .shuffle(cells)
      .slice(0, pick)
      .reduce((a, b) => a + b, 0);
    if (choices(cells, target, pick) === 1) return { cells, target };
  }
  throw new Error("No spreadsheet round");
}

// --- The ladders -----------------------------------------------------------------------------------
// For each game, what each of the 30 levels is made of, easiest first.

const tens = (...values) => values.flatMap((v) => (Array.isArray(v) ? v : [v]));
const steps = (from, by) =>
  Array.from({ length: 10 }, (_, i) => Math.round((from + by * i) * 100) / 100);
const times = (n, v) => Array(n).fill(v);

const sudoku4 = {
  blanks: tens(4, 4, 4, 5, 5, 5, 5, 6, 6, 6, times(5, 7), times(5, 8), times(5, 9), times(5, 10)),
  seconds: tens(
    30,
    29,
    28,
    30,
    29,
    28,
    27,
    30,
    29,
    28,
    28,
    27,
    26,
    25,
    24,
    26,
    25,
    24,
    23,
    22,
    23,
    22,
    21,
    20,
    19,
    20,
    19,
    18,
    17,
    16,
  ),
};
const sudoku6 = {
  blanks: tens(
    6,
    6,
    6,
    7,
    7,
    7,
    8,
    8,
    8,
    8,
    9,
    9,
    9,
    10,
    10,
    10,
    11,
    11,
    11,
    11,
    12,
    12,
    12,
    13,
    13,
    13,
    14,
    14,
    14,
    14,
  ),
  seconds: tens(
    30,
    29,
    28,
    30,
    29,
    28,
    30,
    29,
    28,
    27,
    29,
    28,
    27,
    29,
    28,
    27,
    29,
    28,
    27,
    26,
    28,
    27,
    26,
    27,
    26,
    25,
    26,
    25,
    24,
    23,
  ),
};

const cable = tens(
  // [size, pairs, walls, detour, seconds]
  [
    [5, 3, 0, 0, 30],
    [5, 3, 0, 1, 29],
    [5, 3, 0, 2, 28],
    [5, 3, 0, 2, 26],
    [5, 3, 1, 2, 27],
  ],
  [
    [5, 3, 1, 2, 25],
    [5, 3, 2, 2, 26],
    [5, 3, 2, 2, 24],
    [5, 3, 3, 2, 25],
    [5, 3, 3, 2, 23],
  ],
  [
    [5, 4, 0, 2, 26],
    [5, 4, 1, 2, 25],
    [5, 4, 2, 2, 25],
    [6, 4, 0, 2, 27],
    [6, 4, 1, 3, 27],
  ],
  [
    [6, 4, 2, 3, 26],
    [6, 4, 3, 3, 26],
    [6, 4, 3, 3, 25],
    [6, 4, 4, 3, 25],
    [6, 4, 4, 4, 24],
  ],
  [
    [6, 5, 0, 3, 26],
    [6, 5, 1, 3, 25],
    [6, 5, 2, 3, 24],
    [6, 5, 2, 4, 23],
    [6, 5, 3, 4, 23],
  ],
  [
    [7, 5, 3, 4, 26],
    [7, 5, 4, 4, 25],
    [7, 5, 5, 4, 24],
    [7, 6, 3, 4, 25],
    [7, 6, 4, 4, 24],
  ],
);

const copierMoves = tens(
  5,
  5,
  5,
  6,
  6,
  6,
  7,
  7,
  7,
  8,
  9,
  9,
  9,
  10,
  10,
  10,
  11,
  11,
  11,
  12,
  13,
  13,
  13,
  14,
  14,
  14,
  15,
  15,
  16,
  16,
);
const copierSeconds = tens(
  30,
  28,
  26,
  29,
  27,
  25,
  28,
  26,
  24,
  26,
  28,
  27,
  26,
  28,
  27,
  26,
  28,
  27,
  26,
  27,
  28,
  27,
  26,
  27,
  26,
  25,
  26,
  25,
  26,
  25,
);

const meetings = tens(
  // [meeting sizes, rows, columns, seconds]
  [
    [[2, 2, 2, 2], 3, 3, 30],
    [[2, 2, 2, 2], 3, 3, 28],
    [[3, 2, 2, 2], 3, 4, 30],
    [[3, 2, 2, 2], 3, 4, 28],
    [[3, 3, 2, 2], 3, 4, 29],
  ],
  [
    [[3, 3, 2, 2], 3, 4, 27],
    [[3, 3, 3, 2], 4, 4, 30],
    [[3, 3, 3, 2], 4, 4, 28],
    [[3, 3, 3, 3], 4, 4, 29],
    [[3, 3, 3, 3], 4, 4, 27],
  ],
  [
    [[4, 3, 3, 3], 4, 4, 27],
    [[4, 3, 3, 3], 4, 4, 26],
    [[3, 3, 3, 2, 2], 4, 4, 25],
    [[4, 3, 3, 2, 2], 4, 4, 25],
    [[4, 4, 3, 3, 2], 4, 5, 28],
  ],
  [
    [[4, 4, 3, 3, 2], 4, 5, 27],
    [[4, 4, 3, 3, 3], 4, 5, 27],
    [[4, 4, 4, 3, 3], 4, 5, 27],
    [[4, 4, 4, 3, 3], 4, 5, 26],
    [[4, 4, 4, 4, 3], 4, 5, 26],
  ],
  [
    [[4, 3, 3, 3, 3, 3], 4, 5, 25],
    [[4, 4, 3, 3, 3, 2], 5, 5, 25],
    [[4, 4, 4, 3, 3, 2], 5, 5, 25],
    [[4, 4, 4, 3, 3, 3], 5, 5, 25],
    [[4, 4, 4, 4, 3, 3], 5, 5, 25],
  ],
  [
    [[4, 4, 4, 4, 4, 3], 5, 5, 25],
    [[5, 4, 4, 4, 4, 3], 5, 5, 25],
    [[4, 4, 4, 3, 3, 3, 3], 5, 5, 25],
    [[5, 4, 4, 3, 3, 3, 3], 5, 5, 25],
    [[5, 4, 4, 4, 3, 3, 3], 6, 5, 25],
  ],
);

const sums = tens(
  // [rounds, cells, pick, largest number, seconds]
  [
    [3, 4, 2, 20, 30],
    [3, 4, 2, 30, 28],
    [3, 6, 2, 20, 30],
    [3, 6, 2, 30, 29],
    [3, 6, 2, 50, 28],
  ],
  [
    [3, 6, 2, 60, 27],
    [3, 6, 2, 80, 26],
    [3, 6, 2, 99, 25],
    [4, 6, 2, 50, 30],
    [4, 6, 2, 99, 29],
  ],
  [
    [3, 8, 2, 60, 28],
    [3, 8, 2, 99, 27],
    [4, 8, 2, 60, 30],
    [4, 8, 2, 99, 29],
    [4, 8, 2, 200, 28],
  ],
  [
    [4, 9, 2, 99, 28],
    [4, 9, 2, 200, 27],
    [4, 9, 2, 500, 27],
    [5, 9, 2, 99, 30],
    [5, 9, 2, 500, 30],
  ],
  [
    [3, 6, 3, 30, 28],
    [3, 6, 3, 50, 27],
    [3, 8, 3, 30, 28],
    [3, 8, 3, 50, 27],
    [3, 9, 3, 50, 28],
  ],
  [
    [3, 9, 3, 99, 27],
    [4, 8, 3, 50, 29],
    [4, 8, 3, 99, 28],
    [4, 9, 3, 50, 28],
    [4, 9, 3, 99, 27],
  ],
);

const memory = tens(
  // [pairs, preview seconds, swap after this many misses (0: never), seconds]
  [
    [3, 3, 0, 30],
    [3, 3, 0, 28],
    [3, 2, 0, 28],
    [3, 2, 0, 25],
    [3, 1, 0, 25],
  ],
  [
    [4, 3, 0, 30],
    [4, 3, 0, 28],
    [4, 2, 0, 29],
    [4, 2, 0, 27],
    [4, 1, 0, 27],
  ],
  [
    [4, 0, 0, 28],
    [5, 3, 0, 30],
    [5, 2, 0, 30],
    [5, 2, 0, 28],
    [5, 1, 0, 28],
  ],
  [
    [5, 0, 0, 30],
    [5, 0, 0, 28],
    [6, 3, 0, 30],
    [6, 2, 0, 30],
    [6, 1, 0, 30],
  ],
  [
    [6, 0, 0, 30],
    [6, 2, 4, 30],
    [6, 0, 4, 30],
    [6, 0, 3, 30],
    [7, 3, 0, 30],
  ],
  [
    [7, 0, 0, 30],
    [7, 0, 4, 30],
    [8, 3, 0, 30],
    [8, 2, 0, 30],
    [8, 2, 4, 30],
  ],
);

const stapler = tens(
  // [hits, presses, zone, sweep, swing, shrink, surge]
  [
    [2, 6, 0.3, 2.4],
    [2, 6, 0.28, 2.3],
    [2, 6, 0.26, 2.2],
    [3, 7, 0.28, 2.3],
    [3, 7, 0.26, 2.2],
  ],
  [
    [3, 6, 0.26, 2.1],
    [3, 6, 0.25, 2],
    [3, 6, 0.24, 1.9],
    [3, 6, 0.23, 1.8],
    [3, 6, 0.22, 1.7],
  ],
  [
    [3, 6, 0.22, 1.7, 0.1],
    [3, 6, 0.22, 1.65, 0.15],
    [3, 6, 0.21, 1.65, 0.15],
    [3, 6, 0.22, 1.6, 0, 0.85],
    [3, 6, 0.22, 1.55, 0, 0.82],
  ],
  [
    [3, 6, 0.21, 1.55, 0, 1, 0.3],
    [3, 6, 0.2, 1.5, 0, 1, 0.35],
    [3, 6, 0.2, 1.5, 0.15, 0.9],
    [3, 6, 0.2, 1.45, 0.18, 0.9],
    [4, 7, 0.2, 1.5, 0.15, 0.92],
  ],
  [
    [3, 6, 0.19, 1.4, 0.2, 0.9],
    [3, 6, 0.19, 1.35, 0.15, 0.88, 0.25],
    [3, 6, 0.18, 1.35, 0.2, 0.88, 0.25],
    [4, 7, 0.19, 1.35, 0.2, 0.9, 0.25],
    [4, 7, 0.18, 1.3, 0.2, 0.9, 0.3],
  ],
  [
    [4, 7, 0.18, 1.25, 0.22, 0.9, 0.35],
    [4, 7, 0.17, 1.2, 0.22, 0.9, 0.35],
    [4, 6, 0.17, 1.2, 0.25, 0.9, 0.35],
    [5, 7, 0.17, 1.15, 0.25, 0.92, 0.4],
    [5, 7, 0.16, 1.1, 0.25, 0.92, 0.45],
  ],
);

const coffee = tens(
  // [obstacles, of which block two lanes, seconds, sight]
  [
    [10, 1, 20, 1.8],
    [10, 2, 19, 1.8],
    [11, 2, 20, 1.7],
    [11, 3, 19, 1.7],
    [12, 3, 20, 1.7],
  ],
  [
    [12, 3, 19, 1.6],
    [13, 3, 20, 1.6],
    [13, 4, 19, 1.6],
    [14, 4, 20, 1.5],
    [14, 5, 19, 1.5],
  ],
  [
    [15, 5, 20, 1.5],
    [15, 6, 19, 1.4],
    [16, 6, 20, 1.4],
    [16, 7, 19, 1.4],
    [17, 7, 20, 1.3],
  ],
  [
    [17, 8, 19, 1.3],
    [18, 8, 19, 1.3],
    [19, 9, 19, 1.2],
    [20, 10, 19, 1.2],
    [22, 11, 20, 1.1],
  ],
  [
    [23, 12, 20, 1.1],
    [23, 13, 20, 1.1],
    [24, 13, 20, 1.1],
    [24, 14, 20, 1.05],
    [25, 14, 20, 1.05],
  ],
  [
    [25, 15, 20, 1.05],
    [26, 15, 20, 1.0],
    [26, 16, 20, 1.0],
    [27, 16, 20, 1.0],
    [28, 17, 20, 1.0],
  ],
);

// --- Clocks ----------------------------------------------------------------------------------------

/**
 * The time limits of a game's levels, taken in order: the preferred seconds, cut as far as it takes
 * for each level to ask more per second than the one before.
 */
function clock() {
  let last = 0;
  return (content, preferred) => {
    let seconds = preferred;
    while (content / seconds <= last * 1.001) seconds -= 1;
    last = content / seconds;
    return seconds;
  };
}

// --- Building the banks ----------------------------------------------------------------------------

const nn = (i) => String(i + 1).padStart(2, "0");

/** 30 levels of a game: `make(index, rng)` builds the content of level 0 (easiest) to 29. */
function levels(game, make) {
  return Array.from({ length: 30 }, (_, i) => {
    const difficulty = TIERS[Math.floor(i / 10)];
    const id = `${game}-${difficulty}-${nn(i % 10)}`;
    return { id, difficulty, ...make(i, random(id)) };
  });
}

/** Draws again until the level is not one already made. */
function fresh(seen, draw) {
  for (let i = 0; i < 1000; i += 1) {
    const content = draw();
    const signature = JSON.stringify(content);
    if (!seen.has(signature)) {
      seen.add(signature);
      return content;
    }
  }
  throw new Error("Cannot make another different level");
}

const grid = (game, n, ladder) => {
  const seen = new Set();
  return levels(game, (i, rng) => ({
    seconds: ladder.seconds[i],
    ...fresh(seen, () => sudoku(n, ladder.blanks[i], rng)),
  }));
};

const boards = slideBoards();
const time = {
  cable: clock(),
  sums: clock(),
  memory: clock(),
  coffee: clock(),
  typo: clock(),
  meetings: clock(),
};
let zoneDemand = 0;
const used = new Set();

const BANKS = {
  "sudoku-4x4": grid("sudoku-4x4", 4, sudoku4),
  "sudoku-6x6": grid("sudoku-6x6", 6, sudoku6),
  "inbox-sort": levels("inbox-sort", (i) => ({
    secondsPerEmail: Math.round((3.4 - i * 0.055) * 100) / 100,
    emails: EMAILS[TIERS[Math.floor(i / 10)]][i % 10].split("|").map((line) => ({
      subject: line.replace(/^!/, ""),
      urgent: line.startsWith("!"),
    })),
  })),
  "cable-connect": levels("cable-connect", (i, rng) => {
    const [size, pairs, walls, detour, seconds] = cable[i];
    return {
      // A quarter less time than the other games at the same step.
      seconds: time.cable(pairs * size + walls, Math.round(seconds * 0.75)),
      ...fresh(used, () => cables(size, pairs, walls, detour, rng)),
    };
  }),
  "stapler-timing": levels("stapler-timing", (i) => {
    const [hits, presses, width, sweepSeconds, zoneSwing = 0, shrink = 1, surge = 0] = stapler[i];
    // The zone narrows as far as it takes to ask more than the level before.
    const moving = (1 + 3 * zoneSwing + surge + 3 * (1 - shrink)) * (1 + hits / presses);
    let zoneWidth = width;
    while (moving / (zoneWidth * sweepSeconds) <= zoneDemand * 1.001)
      zoneWidth = Math.round(zoneWidth * 1000 - 2) / 1000;
    zoneDemand = moving / (zoneWidth * sweepSeconds);
    return {
      seconds: 30,
      hits,
      presses,
      zoneWidth,
      sweepSeconds,
      ...(zoneSwing ? { zoneSwing, swingSeconds: 4 } : {}),
      ...(shrink < 1 ? { shrink } : {}),
      ...(surge ? { surge } : {}),
    };
  }),
  "spreadsheet-sum": levels("spreadsheet-sum", (i, rng) => {
    const [rounds, cells, pick, max, seconds] = sums[i];
    return {
      seconds: time.sums(rounds * cells * (pick - 1) ** 2, seconds),
      ...(pick === 2 ? {} : { pick }),
      rounds: Array.from({ length: rounds }, () => sumRound(cells, pick, max, rng)),
    };
  }),
  "meeting-memory": levels("meeting-memory", (i) => {
    const [pairs, preview, swapEvery, seconds] = memory[i];
    const content = pairs * 10 - preview * 2 + (swapEvery ? 12 / swapEvery : 0);
    return {
      seconds: time.memory(content, seconds),
      pairs,
      ...(preview ? { preview } : {}),
      ...(swapEvery ? { swapEvery } : {}),
    };
  }),
  "copier-jam": levels("copier-jam", (i, rng) => ({
    seconds: copierSeconds[i],
    ...fresh(used, () => ({ tiles: Array.from(rng.pick(boards[copierMoves[i]]), Number) })),
  })),
  "coffee-run": levels("coffee-run", (i, rng) => {
    const [count, wide, seconds, sight] = coffee[i];
    const doubles = new Set(rng.shuffle([...Array(count).keys()]).slice(0, wide));
    return {
      seconds: time.coffee((count + wide) / sight, seconds),
      sight,
      ...fresh(used, () => ({
        obstacles: Array.from({ length: count }, (_, n) =>
          doubles.has(n) ? rng.shuffle([0, 1, 2]).slice(0, 2).sort() : rng.int(0, 2),
        ),
      })),
    };
  }),
  "spot-the-typo": (() => {
    // Within a tier the shorter memos come first, each with less time than the one before.
    const sorted = TIERS.flatMap((t) =>
      [...MEMOS[t]].sort((a, b) => a[0].split(/\s+/).length - b[0].split(/\s+/).length),
    );
    const preferred = [...steps(30, -1), ...steps(29, -1), ...steps(29, -1)];
    return levels("spot-the-typo", (i) => ({
      seconds: time.typo(sorted[i][1].length * 20 + sorted[i][0].split(/\s+/).length, preferred[i]),
      memo: sorted[i][0],
      typos: sorted[i][1],
    }));
  })(),
  "calendar-tetris": levels("calendar-tetris", (i, rng) => {
    const [sizes, rows, columns, seconds] = meetings[i];
    const content = sizes.reduce((a, b) => a + b, 0) + 2 * sizes.length;
    return {
      seconds: time.meetings(content, seconds),
      ...fresh(used, () => calendar(rows, columns, sizes, rng)),
    };
  }),
};

/** The tab name of each bank. */
const SIMPLE_NAMES = {
  "sudoku-4x4": "Sudoku 4×4",
  "sudoku-6x6": "Sudoku 6×6",
  "inbox-sort": "Inbox Sort",
  "cable-connect": "Cable Connect",
  "stapler-timing": "Stapler Timing",
  "spreadsheet-sum": "Spreadsheet Sum",
  "meeting-memory": "Meeting Memory",
  "copier-jam": "Copier Jam",
  "coffee-run": "Coffee Run",
  "spot-the-typo": "Spot the Typo",
  "calendar-tetris": "Calendar Tetris",
};

const style = await resolveConfig(new URL("x.json", OUT).pathname);
for (const [gameType, puzzles] of Object.entries(BANKS)) {
  const bank = {
    format: "9to5-puzzle-bank",
    version: 1,
    simplename: SIMPLE_NAMES[gameType],
    id: `shared-${gameType}`,
    gameType,
    puzzles,
  };
  writeFileSync(
    new URL(`${gameType}.json`, OUT),
    await format(JSON.stringify(bank), { ...style, parser: "json" }),
  );
}
