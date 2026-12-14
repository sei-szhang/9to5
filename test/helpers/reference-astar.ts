import { OpenSet, type Cell, type GridShape } from "../../src/core";

/**
 * Plain 8-connected A* (octile, no corner cutting), kept deliberately simple as the reference
 * that the production Jump Point Search is checked against. Returns the optimal cost or undefined.
 */
export function referencePathCost(
  shape: GridShape,
  passable: (x: number, y: number) => boolean,
  start: Cell,
  goal: Cell,
): number | undefined {
  const free = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < shape.width && y < shape.height && passable(x, y);
  if (!free(start.x, start.y) || !free(goal.x, goal.y)) return undefined;
  const size = shape.width * shape.height;
  const g = new Float64Array(size).fill(Infinity);
  const closed = new Uint8Array(size);
  const open = new OpenSet();
  const h = (x: number, y: number): number => {
    const dx = Math.abs(x - goal.x);
    const dy = Math.abs(y - goal.y);
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  };
  const s = start.y * shape.width + start.x;
  g[s] = 0;
  open.push(s, h(start.x, start.y), h(start.x, start.y));
  for (let i = open.pop(); i !== -1; i = open.pop()) {
    if (closed[i]) continue;
    closed[i] = 1;
    const x = i % shape.width;
    const y = (i - x) / shape.width;
    if (x === goal.x && y === goal.y) return g[i];
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if ((dx === 0 && dy === 0) || !free(x + dx, y + dy)) continue;
        if (dx !== 0 && dy !== 0 && (!free(x + dx, y) || !free(x, y + dy))) continue;
        const n = (y + dy) * shape.width + x + dx;
        const cost = (g[i] ?? 0) + (dx !== 0 && dy !== 0 ? Math.SQRT2 : 1);
        if (!closed[n] && cost < (g[n] ?? Infinity)) {
          g[n] = cost;
          open.push(n, cost + h(x + dx, y + dy), h(x + dx, y + dy));
        }
      }
    }
  }
  return undefined;
}
