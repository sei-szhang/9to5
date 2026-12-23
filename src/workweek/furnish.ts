import { polygonContains, segmentsIntersect, type Vec2 } from "../core";
import type { Blueprint } from "../plan";
import type {
  FurnishingDefinition,
  FurnishingPlacement,
  Pt,
  ScenarioFiles,
  ScenarioProblem,
} from "./types";

/** A placement resolved in plan meters (scale 1), before the world scale. */
export interface Furnishing {
  readonly id: string;
  readonly def: FurnishingDefinition;
  readonly floorId: string;
  readonly spaceId: string;
  /** Footprint center, plan meters. */
  readonly center: Vec2;
  /** Clockwise from plan +x (y down), radians. */
  readonly yaw: number;
  readonly scale: number;
  /** Footprint width (local x) and depth (local z), meters, scaled. */
  readonly size: Vec2;
  /** Footprint corners, plan meters. */
  readonly corners: readonly Vec2[];
  /** Where a player stands to use it: an offset from the center (plan meters), if any. */
  readonly approachOffset: Vec2 | undefined;
  readonly canStart: boolean;
  readonly paletteId: string | undefined;
  /** The days it is there; every day when undefined (SCR-1062). */
  readonly days?: FurnishingPlacement["days"];
}

const ORIGIN: Vec2 = [0, 0];

/** How far furnishings keep from a door's center, so thresholds and approaches stay clear. */
export const DOOR_CLEARANCE_M = 0.75;

/** Local (width, depth) to a plan offset, rotated by `yaw` clockwise (plan y is down). */
export function rotateLocal(local: Pt, yaw: number): Vec2 {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [local[0] * c - local[1] * s, local[0] * s + local[1] * c];
}

function bbox(poly: readonly Pt[]): { min: Vec2; max: Vec2 } {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  return { min: [Math.min(...xs), Math.min(...ys)], max: [Math.max(...xs), Math.max(...ys)] };
}

/** The placement's center: `at`, or `atPct` of the space's bounding box. */
export function placementCenter(p: FurnishingPlacement, space: readonly Pt[]): Vec2 {
  if (p.at) return [p.at[0], p.at[1]];
  const pct = p.atPct ?? [50, 50];
  const { min, max } = bbox(space);
  return [min[0] + ((max[0] - min[0]) * pct[0]) / 100, min[1] + ((max[1] - min[1]) * pct[1]) / 100];
}

/** Resolves one placement in plan meters. */
export function resolvePlacement(
  p: FurnishingPlacement,
  def: FurnishingDefinition,
  space: readonly Pt[],
): Furnishing {
  const center = placementCenter(p, space);
  const yaw = (p.yawDeg * Math.PI) / 180;
  const scale = p.scale ?? 1;
  const size: Vec2 = [def.sizeM[0] * scale, def.sizeM[1] * scale];
  const hw = size[0] / 2;
  const hd = size[1] / 2;
  const corners = (
    [
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ] as const
  ).map((l): Vec2 => {
    const o = rotateLocal(l, yaw);
    return [center[0] + o[0], center[1] + o[1]];
  });
  const offset = def.interactionOffsetM;
  const approachOffset: Vec2 | undefined = p.interactionAt
    ? [p.interactionAt[0] - center[0], p.interactionAt[1] - center[1]]
    : offset
      ? rotateLocal([offset[0] * scale, offset[1] * scale], yaw)
      : undefined;
  return {
    id: p.id,
    def,
    floorId: p.floorId,
    spaceId: p.spaceId,
    center,
    yaw,
    scale,
    size,
    corners,
    approachOffset,
    canStart: p.canStart === true,
    paletteId: p.paletteId,
    days: p.days,
  };
}

/** True when a convex quad lies inside a (possibly concave) polygon. */
function quadInside(quad: readonly Vec2[], poly: readonly Pt[]): boolean {
  if (!quad.every((c) => polygonContains(poly, c))) return false;
  for (let i = 0; i < quad.length; i += 1) {
    const a = quad[i] ?? ORIGIN;
    const b = quad[(i + 1) % quad.length] ?? ORIGIN;
    for (let j = 0; j < poly.length; j += 1) {
      const c = poly[j] ?? ORIGIN;
      const d = poly[(j + 1) % poly.length] ?? ORIGIN;
      if (segmentsIntersect(a, b, c, d)) return false;
    }
  }
  return true;
}

/** Separating-axis test for two convex polygons (touching edges do not overlap). */
export function convexOverlap(a: readonly Vec2[], b: readonly Vec2[]): boolean {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i += 1) {
      const p = poly[i] ?? ORIGIN;
      const q = poly[(i + 1) % poly.length] ?? ORIGIN;
      const axis: Vec2 = [q[1] - p[1], p[0] - q[0]];
      const proj = (pts: readonly Vec2[]): [number, number] => {
        const v = pts.map((t) => t[0] * axis[0] + t[1] * axis[1]);
        return [Math.min(...v), Math.max(...v)];
      };
      const [a0, a1] = proj(a);
      const [b0, b1] = proj(b);
      if (a1 <= b0 + 1e-9 || b1 <= a0 + 1e-9) return false;
    }
  }
  return true;
}

function distanceToQuad(p: Vec2, quad: readonly Vec2[]): number {
  if (polygonContains(quad, p)) return 0;
  let best = Infinity;
  for (let i = 0; i < quad.length; i += 1) {
    const a = quad[i] ?? ORIGIN;
    const b = quad[(i + 1) % quad.length] ?? ORIGIN;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const t = Math.max(
      0,
      Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)),
    );
    best = Math.min(best, Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t));
  }
  return best;
}

/**
 * Resolves the layout and checks each footprint against its room polygon, the other solid
 * footprints and door clearance (docs/spec/04-scenario-format.md, "Fit"). A placement that does
 * not fit is reported, never moved.
 */
export function resolveLayout(
  files: ScenarioFiles,
  plan: Blueprint,
): { readonly furnishings: readonly Furnishing[]; readonly problems: readonly ScenarioProblem[] } {
  const file = files.setup.files.furnishingLayout;
  const defs = new Map(files.furnishingBank.definitions.map((d) => [d.id, d]));
  const floors = new Map(plan.floors.map((f) => [f.id, f]));
  const problems: ScenarioProblem[] = [];
  const furnishings: Furnishing[] = [];
  for (const p of files.furnishingLayout.placements) {
    const def = defs.get(p.furnishingId);
    const floor = floors.get(p.floorId);
    const space = floor?.spaces.find((s) => s.id === p.spaceId);
    if (!def || !floor || !space) continue;
    const f = resolvePlacement(p, def, space.polygon);
    furnishings.push(f);
    if (!quadInside(f.corners, space.polygon)) {
      problems.push({ file, id: p.id, message: "The footprint does not fit inside its room." });
    }
    for (const c of floor.connections) {
      if (distanceToQuad(c.at, f.corners) < DOOR_CLEARANCE_M) {
        problems.push({ file, id: p.id, message: `The footprint blocks door "${c.id}".` });
      }
    }
    if (f.approachOffset && !polygonContains(space.polygon, approachPoint(f))) {
      problems.push({ file, id: p.id, message: "The approach point is outside the room." });
    }
  }
  checkOverlaps(file, furnishings, problems);
  return { furnishings, problems };
}

/** The approach point in plan meters (scale 1). */
export function approachPoint(f: Furnishing): Vec2 {
  const o = f.approachOffset ?? [0, 0];
  return [f.center[0] + o[0], f.center[1] + o[1]];
}

function checkOverlaps(file: string, items: readonly Furnishing[], out: ScenarioProblem[]): void {
  const solids = items.filter((f) => f.def.solid);
  solids.forEach((a, i) => {
    for (const b of solids.slice(i + 1)) {
      if (a.floorId === b.floorId && convexOverlap(a.corners, b.corners)) {
        out.push({ file, id: a.id, message: `The footprint overlaps "${b.id}".` });
      }
    }
    if (a.approachOffset) {
      const p = approachPoint(a);
      const blocker = solids.find(
        (b) => b !== a && b.floorId === a.floorId && polygonContains(b.corners, p),
      );
      if (blocker)
        out.push({ file, id: a.id, message: `The approach point is inside "${blocker.id}".` });
    }
  });
}
