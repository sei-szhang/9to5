/** Calendar tetris. */
import type { Levels, Placement } from "../types";
import { key } from "./shared";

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
