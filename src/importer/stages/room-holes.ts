import type { Vec2 } from "../../core";
import { componentMask, type Component } from "../lib/components";
import { simplifyRing, traceOuterContour } from "../lib/contour";

/** Width (px) of the cut that joins a hole to the outer boundary; > 2 × RDP epsilon. */
const CHANNEL_PX = 4;

/** Background cells of `m` not connected to its border (4-connected), as hole components. */
function holes(m: { width: number; height: number; data: Uint8Array }): number[][] {
  const { width: w, height: h, data } = m;
  const seen = new Uint8Array(w * h);
  const out: number[][] = [];
  const flood = (start: number): number[] => {
    const cells = [start];
    seen[start] = 1;
    // `cells` grows while it is walked (breadth-first fill).
    for (let k = 0, i = start; k < cells.length; k += 1, i = cells[k] ?? 0) {
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < w * h && !seen[j] && !data[j]) {
          seen[j] = 1;
          cells.push(j);
        }
      }
    }
    return cells;
  };
  for (let x = 0; x < w; x += 1) {
    for (const i of [x, (h - 1) * w + x]) if (!data[i] && !seen[i]) flood(i);
  }
  for (let y = 0; y < h; y += 1) {
    for (const i of [y * w, y * w + w - 1]) if (!data[i] && !seen[i]) flood(i);
  }
  for (let i = 0; i < w * h; i += 1) if (!data[i] && !seen[i]) out.push(flood(i));
  return out;
}

/** Clears a CHANNEL_PX-wide cut straight up from the hole's top cell to the mask's edge. */
function carve(m: { width: number; data: Uint8Array }, hole: readonly number[]): void {
  const top = Math.min(...hole);
  const x0 = top % m.width;
  const y0 = (top - x0) / m.width;
  const half = Math.floor(CHANNEL_PX / 2);
  for (let y = y0; y >= 0; y -= 1) {
    for (let dx = -half; dx < CHANNEL_PX - half; dx += 1) {
      const x = x0 + dx;
      if (x >= 0 && x < m.width) m.data[y * m.width + x] = 0;
    }
  }
}

/**
 * Room outline with its large holes cut in (issue #2, real plans and suite cases 23–28): a corridor
 * that rings other rooms used to get only its outer contour, so the rooms inside it also lay inside
 * the corridor polygon. Each hole of at least `minHolePx` cells is joined to the outside by a narrow
 * cut, so the traced ring runs around it and stays a simple polygon. Smaller holes (columns) stay.
 */
export function roomPolygon(
  c: Component,
  imageWidth: number,
  epsilon: number,
  minHolePx: number,
): Vec2[] {
  const m = componentMask(c, imageWidth, 1);
  for (let pass = 0; pass < 64; pass += 1) {
    const big = holes(m).filter((h) => h.length >= minHolePx);
    const first = big[0];
    if (!first) break;
    carve(m, first);
  }
  return simplifyRing(traceOuterContour(m), epsilon).map((p) => [p[0] + m.x0, p[1] + m.y0]);
}
