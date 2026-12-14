import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { FlagGrid, CellFlag } from "../grid";
import { referencePathCost } from "../../../test/helpers/reference-astar";
import { OpenSet, PathFinder, findPath, nearestPassable, octile } from "./index";

/** Builds a grid from rows of '.', '#' characters. */
function parse(rows: string[]): FlagGrid {
  const grid = new FlagGrid(rows[0]!.length, rows.length);
  rows.forEach((row, y) => {
    row.split("").forEach((ch, x) => {
      grid.set(x, y, ch === "#" ? CellFlag.WALL : CellFlag.WALKABLE);
    });
  });
  return grid;
}
const passable = (g: FlagGrid) => (x: number, y: number) => g.isPassable(x, y);

describe("A* (doc 08 §5)", () => {
  it("finds the straight path in open space with octile cost", () => {
    const g = parse(["......", "......", "......"]);
    const r = findPath(g, passable(g), { x: 0, y: 0 }, { x: 5, y: 2 });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.cost).toBeCloseTo(octile({ x: 0, y: 0 }, { x: 5, y: 2 }), 9);
      expect(r.value.cells[0]).toEqual({ x: 0, y: 0 });
      expect(r.value.cells.at(-1)).toEqual({ x: 5, y: 2 });
    }
  });

  it("routes through a door gap", () => {
    const g = parse(["..#..", "..#..", ".....", "..#.."]);
    const r = findPath(g, passable(g), { x: 0, y: 0 }, { x: 4, y: 0 });
    expect(r.ok && r.value.cells.some((c) => c.x === 2 && c.y === 2)).toBe(true);
  });

  it("never cuts corners diagonally", () => {
    const g = parse([".#", ".."]);
    const r = findPath(g, passable(g), { x: 0, y: 0 }, { x: 1, y: 1 });
    expect(r.ok && r.value.cells).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ]);
  });

  it("reports blocked start, blocked goal, no path and node limit", () => {
    const g = parse([".#.", ".#.", ".#."]);
    expect(findPath(g, passable(g), { x: 1, y: 0 }, { x: 0, y: 0 })).toMatchObject({
      ok: false,
      error: { code: "PATH_START_BLOCKED" },
    });
    expect(findPath(g, passable(g), { x: 0, y: 0 }, { x: 9, y: 9 })).toMatchObject({
      ok: false,
      error: { code: "PATH_GOAL_BLOCKED" },
    });
    expect(findPath(g, passable(g), { x: 0, y: 0 }, { x: 2, y: 2 })).toMatchObject({
      ok: false,
      error: { code: "PATH_NONE" },
    });
    const open = parse(["........", "........", "........"]);
    expect(
      findPath(open, passable(open), { x: 0, y: 0 }, { x: 7, y: 2 }, { maxNodes: 0 }),
    ).toMatchObject({
      ok: false,
      error: { code: "PATH_NODE_LIMIT" },
    });
  });

  it("NFR-DET-01 is deterministic and optimal against Dijkstra-free bounds (property)", () => {
    fc.assert(
      fc.property(fc.array(fc.boolean(), { minLength: 100, maxLength: 100 }), (walls) => {
        const g = new FlagGrid(10, 10);
        walls.forEach((w, i) => {
          g.cells[i] = w && i !== 0 && i !== 99 ? CellFlag.WALL : CellFlag.WALKABLE;
        });
        const a = findPath(g, passable(g), { x: 0, y: 0 }, { x: 9, y: 9 });
        const b = findPath(g, passable(g), { x: 0, y: 0 }, { x: 9, y: 9 });
        expect(a).toEqual(b);
        if (a.ok) {
          expect(a.value.cost).toBeGreaterThanOrEqual(
            octile({ x: 0, y: 0 }, { x: 9, y: 9 }) - 1e-9,
          );
          for (const c of a.value.cells) expect(g.isPassable(c.x, c.y)).toBe(true);
          for (let i = 1; i < a.value.cells.length; i += 1) {
            const p = a.value.cells[i - 1]!;
            const q = a.value.cells[i]!;
            expect(Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y))).toBe(1);
          }
        }
      }),
      { numRuns: 200 },
    );
  });
});

describe("Jump Point Search equals plain A* (doc 08 §5)", () => {
  const randomGrid = fc.record({
    w: fc.integer({ min: 2, max: 24 }),
    h: fc.integer({ min: 2, max: 24 }),
    density: fc.double({ min: 0, max: 0.45, noNaN: true }),
    seed: fc.nat(),
    sx: fc.nat(),
    sy: fc.nat(),
    gx: fc.nat(),
    gy: fc.nat(),
  });

  it("finds a path exactly when one exists, with the optimal cost (property)", () => {
    fc.assert(
      fc.property(randomGrid, ({ w, h, density, seed, sx, sy, gx, gy }) => {
        const g = new FlagGrid(w, h);
        let state = seed >>> 0;
        for (let i = 0; i < w * h; i += 1) {
          state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
          g.cells[i] = state / 2 ** 32 < density ? CellFlag.WALL : CellFlag.WALKABLE;
        }
        const start = { x: sx % w, y: sy % h };
        const goal = { x: gx % w, y: gy % h };
        const pass = passable(g);
        const expected = referencePathCost(g, pass, start, goal);
        const got = findPath(g, pass, start, goal);
        if (expected === undefined) {
          expect(got.ok).toBe(false);
          return;
        }
        expect(got.ok).toBe(true);
        if (!got.ok) return;
        expect(got.value.cost).toBeCloseTo(expected, 9);
        const cells = got.value.cells;
        expect(cells[0]).toEqual(start);
        expect(cells.at(-1)).toEqual(goal);
        let walked = 0;
        for (let i = 1; i < cells.length; i += 1) {
          const p = cells[i - 1]!;
          const q = cells[i]!;
          const dx = q.x - p.x;
          const dy = q.y - p.y;
          expect(Math.max(Math.abs(dx), Math.abs(dy))).toBe(1);
          expect(g.isPassable(q.x, q.y)).toBe(true);
          if (dx !== 0 && dy !== 0)
            expect(g.isPassable(p.x + dx, p.y) && g.isPassable(p.x, p.y + dy)).toBe(true);
          walked += dx !== 0 && dy !== 0 ? Math.SQRT2 : 1;
        }
        expect(walked).toBeCloseTo(expected, 9);
      }),
      { numRuns: 1500 },
    );
  });

  it("reuses one PathFinder across many queries", () => {
    const g = parse(["......", ".####.", "......"]);
    const finder = new PathFinder(g);
    for (let i = 0; i < 5; i += 1) {
      const r = finder.find(passable(g), { x: 0, y: 1 }, { x: 5, y: 1 });
      expect(r.ok && r.value.cost).toBeCloseTo(
        referencePathCost(g, passable(g), { x: 0, y: 1 }, { x: 5, y: 1 })!,
        9,
      );
    }
    expect(finder.find(passable(g), { x: 1, y: 1 }, { x: 5, y: 1 })).toMatchObject({ ok: false });
  });
});

describe("nearestPassable (target adjustment, doc 08 §5)", () => {
  it("returns the start when it is passable", () => {
    const g = parse(["..."]);
    expect(nearestPassable(g, passable(g), { x: 1, y: 0 }, 3)).toEqual({ x: 1, y: 0 });
  });

  it("moves a target out of a wall to the closest free cell", () => {
    const g = parse(["###.", "####", "#..."]);
    expect(nearestPassable(g, passable(g), { x: 0, y: 0 }, 3)).toEqual({ x: 1, y: 2 });
  });

  it("gives up beyond the radius", () => {
    const g = parse(["####", "###."]);
    expect(nearestPassable(g, passable(g), { x: 0, y: 0 }, 2)).toBeUndefined();
  });
});

describe("OpenSet", () => {
  it("pops by f, then h, then index, growing as needed (property)", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.tuple(fc.integer({ min: 0, max: 9 }), fc.integer({ min: 0, max: 9 }), fc.nat(1000)),
          { maxLength: 300 },
        ),
        (entries) => {
          const set = new OpenSet(4);
          entries.forEach(([f, h, i]) => {
            set.push(i, f, h);
          });
          const out: number[] = [];
          while (set.size > 0) out.push(set.pop());
          const expected = [...entries]
            .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
            .map((e) => e[2]);
          expect(out).toEqual(expected);
          expect(set.pop()).toBe(-1);
        },
      ),
    );
  });
});
