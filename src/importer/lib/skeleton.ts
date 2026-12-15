import type { Vec2 } from "../../core";
import type { Mask } from "../types";

/**
 * Guo–Hall thinning of a binary mask (returns a new mask, 8-connected one-pixel-wide lines).
 * Unlike Zhang–Suen it keeps two-pixel-thick diagonal strokes such as door leaves.
 */
export function thin(m: Mask): Mask {
  const w = m.width;
  const h = m.height;
  const img = Uint8Array.from(m.data);
  const remove: number[] = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (let pass = 0; pass < 2; pass += 1) {
      remove.length = 0;
      for (let y = 1; y < h - 1; y += 1) {
        for (let x = 1; x < w - 1; x += 1) {
          const i = y * w + x;
          if (img[i] && shouldRemove(img, w, i, pass)) remove.push(i);
        }
      }
      for (const i of remove) img[i] = 0;
      if (remove.length > 0) changed = true;
    }
  }
  return { width: w, height: h, data: img };
}

function shouldRemove(img: Uint8Array, w: number, i: number, pass: number): boolean {
  const p2 = img[i - w] ?? 0;
  const p3 = img[i - w + 1] ?? 0;
  const p4 = img[i + 1] ?? 0;
  const p5 = img[i + w + 1] ?? 0;
  const p6 = img[i + w] ?? 0;
  const p7 = img[i + w - 1] ?? 0;
  const p8 = img[i - 1] ?? 0;
  const p9 = img[i - w - 1] ?? 0;
  const c = (+!p2 & (p3 | p4)) + (+!p4 & (p5 | p6)) + (+!p6 & (p7 | p8)) + (+!p8 & (p9 | p2));
  if (c !== 1) return false;
  const n1 = (p9 | p2) + (p3 | p4) + (p5 | p6) + (p7 | p8);
  const n2 = (p2 | p3) + (p4 | p5) + (p6 | p7) + (p8 | p9);
  const n = Math.min(n1, n2);
  if (n < 2 || n > 3) return false;
  const mm = pass === 0 ? (p6 | p7 | +!p9) & p8 : (p2 | p3 | +!p5) & p4;
  return mm === 0;
}

/** Edge of the skeleton graph: a pixel path between two nodes (or a closed loop). */
export interface SkeletonEdge {
  readonly path: Vec2[];
  readonly closed: boolean;
}

const N8: readonly (readonly [number, number])[] = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];

function neighbors(s: Mask, i: number): number[] {
  const x = i % s.width;
  const y = (i - x) / s.width;
  const out: number[] = [];
  const at = (px: number, py: number): boolean =>
    px >= 0 && py >= 0 && px < s.width && py < s.height && s.data[py * s.width + px] === 1;
  for (const [dx, dy] of N8) {
    if (!at(x + dx, y + dy)) continue;
    // A diagonal step that a 4-neighbor already bridges is redundant (avoids false junctions).
    if (dx !== 0 && dy !== 0 && (at(x + dx, y) || at(x, y + dy))) continue;
    out.push((y + dy) * s.width + x + dx);
  }
  return out;
}

function toPoint(s: Mask, i: number): Vec2 {
  const x = i % s.width;
  return [x + 0.5, (i - x) / s.width + 0.5];
}

/**
 * Splits a skeleton into edges between nodes (pixels whose neighbor count is not 2). Each edge
 * path starts and ends at the node pixels. Isolated loops become closed edges.
 */
export function skeletonEdges(s: Mask): SkeletonEdge[] {
  const degree = new Uint8Array(s.data.length);
  for (let i = 0; i < s.data.length; i += 1) if (s.data[i]) degree[i] = neighbors(s, i).length;
  const visitedEdge = new Set<string>();
  const usedPixel = new Uint8Array(s.data.length);
  const edges: SkeletonEdge[] = [];
  const isNode = (i: number): boolean => s.data[i] === 1 && degree[i] !== 2;
  for (let i = 0; i < s.data.length; i += 1) {
    if (!isNode(i)) continue;
    usedPixel[i] = 1;
    for (const n of neighbors(s, i)) {
      const key = `${String(Math.min(i, n))}:${String(Math.max(i, n))}`;
      if (visitedEdge.has(key)) continue;
      const path = walk(s, i, n, isNode, visitedEdge, usedPixel);
      edges.push({ path: path.map((p) => toPoint(s, p)), closed: false });
    }
  }
  for (let i = 0; i < s.data.length; i += 1) {
    if (!s.data[i] || usedPixel[i]) continue;
    const next = neighbors(s, i)[0];
    if (next === undefined) {
      usedPixel[i] = 1;
      continue;
    }
    usedPixel[i] = 1;
    const path = walk(s, i, next, (j) => j === i, visitedEdge, usedPixel);
    edges.push({ path: path.map((p) => toPoint(s, p)), closed: true });
  }
  return edges;
}

function walk(
  s: Mask,
  from: number,
  first: number,
  stop: (i: number) => boolean,
  visitedEdge: Set<string>,
  usedPixel: Uint8Array,
): number[] {
  const path = [from];
  let prev = from;
  let cur = first;
  for (;;) {
    visitedEdge.add(`${String(Math.min(prev, cur))}:${String(Math.max(prev, cur))}`);
    path.push(cur);
    if (stop(cur)) break;
    usedPixel[cur] = 1;
    const next = neighbors(s, cur).find(
      (n) =>
        n !== prev &&
        !visitedEdge.has(`${String(Math.min(cur, n))}:${String(Math.max(cur, n))}`) &&
        (stop(n) || !usedPixel[n]),
    );
    if (next === undefined) break;
    prev = cur;
    cur = next;
  }
  return path;
}
