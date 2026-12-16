import { polygonContains, type RoomSpec, type Vec2 } from "../../core";
import { createMask, drawLine, simplifyRing, traceOuterContour } from "../../importer";
import type { EditorFloor } from "./draft";
import { newElementId, type EditResult } from "./edits";

/** Grid cells across the longer side of the plan for the fill (keeps big plans fast). */
const FILL_GRID_CELLS = 900;
/** A filled area larger than this share of the plan is taken as a leak. */
const MAX_PLAN_SHARE = 0.25;

interface Grid {
  readonly cell: number;
  readonly w: number;
  readonly h: number;
}

/** Walls (and detected doors, as closed lines) drawn into a cell mask, `extra` px thicker. */
function wallMask(floor: EditorFloor, g: Grid, extra: number): Uint8Array {
  const m = createMask(g.w, g.h);
  const s = (p: Vec2): [number, number] => [p[0] / g.cell, p[1] / g.cell];
  for (const wall of floor.walls)
    drawLine(m, s(wall.a), s(wall.b), (wall.thicknessPx + extra) / g.cell);
  for (const d of floor.doors) {
    const u: Vec2 = [
      Math.cos(d.wallAngleRad) * (d.widthPx / 2),
      Math.sin(d.wallAngleRad) * (d.widthPx / 2),
    ];
    const a: Vec2 = [d.center[0] - u[0], d.center[1] - u[1]];
    const b: Vec2 = [d.center[0] + u[0], d.center[1] + u[1]];
    drawLine(m, s(a), s(b), (4 + extra) / g.cell);
  }
  return m.data;
}

const STEPS = [1, -1, 0, 0];

/** Breadth-first fill from `seeds` over free cells, at most `maxSteps` rings (Infinity: all). */
function grow(
  free: Uint8Array,
  g: Grid,
  seeds: number[],
  into: Uint8Array,
  maxSteps: number,
): void {
  let ring = seeds.filter((i) => free[i] === 0 && into[i] === 0);
  for (const i of ring) into[i] = 1;
  for (let step = 0; ring.length > 0 && step < maxSteps; step += 1) {
    const next: number[] = [];
    for (const i of ring) {
      const x = i % g.w;
      for (let k = 0; k < 4; k += 1) {
        const nx = x + (STEPS[k] ?? 0);
        const j = i + (STEPS[k] ?? 0) + (STEPS[3 - k] ?? 0) * g.w;
        if (nx < 0 || nx >= g.w || j < 0 || j >= free.length) continue;
        if (free[j] === 0 && into[j] === 0) {
          into[j] = 1;
          next.push(j);
        }
      }
    }
    ring = next;
  }
}

function touchesEdge(m: Uint8Array, g: Grid): boolean {
  for (let x = 0; x < g.w; x += 1) if (m[x] || m[(g.h - 1) * g.w + x]) return true;
  for (let y = 0; y < g.h; y += 1) if (m[y * g.w] || m[y * g.w + g.w - 1]) return true;
  return false;
}

/** The typical door width on the floor, in image pixels (gaps this wide are closed for the fill). */
function gapPx(floor: EditorFloor): number {
  const widths = floor.doors.map((d) => d.widthPx).sort((a, b) => a - b);
  // 1.6 × a door: a missed opening is often a double door.
  return 1.6 * (widths[Math.floor(widths.length / 2)] ?? 0.9 / floor.scaleEstimate.metersPerPixel);
}

/**
 * Click-to-fill a room the importer missed (issue #2 feedback 4): the area around `p` bounded by
 * walls becomes a new room. Openings up to 1.6 doors wide are bridged (a missed door leaves a gap in
 * the wall), so the fill stays in the room; an area that reaches the plan's edge, or covers more
 * than a quarter of it, is refused.
 */
export function fillRoom(floor: EditorFloor, p: Vec2): EditResult {
  if (floor.rooms.some((r) => polygonContains(r.polygon, p))) {
    return { refused: "That spot is already in a room." };
  }
  const W = floor.source.widthPx;
  const H = floor.source.heightPx;
  const cell = Math.max(1, Math.max(W, H) / FILL_GRID_CELLS);
  const g: Grid = { cell, w: Math.ceil(W / cell), h: Math.ceil(H / cell) };
  const gap = gapPx(floor);
  const seed = Math.floor(p[1] / cell) * g.w + Math.floor(p[0] / cell);
  // Fill with walls thickened by a door width (bridges gaps), then grow back over the thin walls.
  const core = new Uint8Array(g.w * g.h);
  grow(wallMask(floor, g, gap), g, [seed], core, Infinity);
  const area = core.reduce((n, v) => n + v, 0);
  if (area === 0) return { refused: "Click inside the room, away from its walls." };
  if (touchesEdge(core, g) || area > MAX_PLAN_SHARE * g.w * g.h) {
    return { refused: "That area isn't closed by walls. Click inside a room." };
  }
  const region = core.slice();
  const seeds: number[] = [];
  core.forEach((v, i) => {
    if (v) seeds.push(i);
  });
  region.fill(0);
  grow(wallMask(floor, g, 0), g, seeds, region, Math.ceil(gap / 2 / cell) + 1);
  const ring = simplifyRing(traceOuterContour({ width: g.w, height: g.h, data: region }), 1.5);
  if (ring.length < 3) return { refused: "That area is too small for a room." };
  const room: RoomSpec = {
    id: newElementId(floor, "rooms", "room"),
    origin: "manual",
    confidence: 1,
    polygon: ring.map((q) => [q[0] * cell, q[1] * cell] as [number, number]),
    type: "unknown",
    bookable: false,
    restricted: false,
  };
  return {
    type: "insert",
    floorId: floor.id,
    collection: "rooms",
    items: [{ index: floor.rooms.length, element: room }],
  };
}
