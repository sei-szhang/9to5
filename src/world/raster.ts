import { boundingRect, distanceToSegment, polygonContains, type Vec2 } from "../core";
import type { NavGrid } from "./nav-grid";

/** Calls `visit` for every cell whose center is within `halfWidth` of segment ab. */
export function forCellsNearSegment(
  grid: NavGrid,
  a: Vec2,
  b: Vec2,
  halfWidth: number,
  visit: (x: number, y: number) => void,
): void {
  const lo = grid.cellOf([Math.min(a[0], b[0]) - halfWidth, Math.min(a[1], b[1]) - halfWidth]);
  const hi = grid.cellOf([Math.max(a[0], b[0]) + halfWidth, Math.max(a[1], b[1]) + halfWidth]);
  for (let y = Math.max(0, lo.y); y <= Math.min(grid.height - 1, hi.y); y += 1) {
    for (let x = Math.max(0, lo.x); x <= Math.min(grid.width - 1, hi.x); x += 1) {
      if (distanceToSegment(grid.center(x, y), a, b) <= halfWidth) visit(x, y);
    }
  }
}

/** Calls `visit` for every cell whose center lies inside the polygon. */
export function forCellsInPolygon(
  grid: NavGrid,
  polygon: readonly Vec2[],
  visit: (x: number, y: number) => void,
): void {
  const r = boundingRect(polygon);
  const lo = grid.cellOf([r.x, r.y]);
  const hi = grid.cellOf([r.x + r.width, r.y + r.height]);
  for (let y = Math.max(0, lo.y); y <= Math.min(grid.height - 1, hi.y); y += 1) {
    for (let x = Math.max(0, lo.x); x <= Math.min(grid.width - 1, hi.x); x += 1) {
      if (polygonContains(polygon, grid.center(x, y))) visit(x, y);
    }
  }
}

/** 4-connected flood fill from every border cell through cells where `open` holds. */
export function floodFromBorder(
  grid: NavGrid,
  open: (index: number) => boolean,
  mark: (index: number) => void,
): void {
  const { width, height } = grid;
  const seen = new Uint8Array(width * height);
  const stack: number[] = [];
  const push = (i: number): void => {
    if (seen[i] === 0 && open(i)) {
      seen[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < width; x += 1) {
    push(x);
    push((height - 1) * width + x);
  }
  for (let y = 0; y < height; y += 1) {
    push(y * width);
    push(y * width + width - 1);
  }
  while (stack.length > 0) {
    const i = stack.pop() ?? 0;
    mark(i);
    const x = i % width;
    if (x > 0) push(i - 1);
    if (x < width - 1) push(i + 1);
    if (i >= width) push(i - width);
    if (i < width * (height - 1)) push(i + width);
  }
}
