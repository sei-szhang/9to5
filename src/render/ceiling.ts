/**
 * The ceiling first person sees (SCR-2191): each room's in a light shade of its own floor and
 * walls, with beams, tiles or coffers by the floor's color, lamps and now and then a fan or a
 * vent. It is one unlit mesh with vertex colors per floor; which room gets what follows its id, so
 * a room looks the same every visit.
 */
import * as THREE from "three";
import type { PlanMesh } from "../world";
import type { StyleId, Vec2 } from "../core";

/** A room to roof over, with the colors of its floor and walls. */
export interface CeilingRoom {
  readonly slab: PlanMesh & { readonly roomId: string };
  readonly floor: string;
  readonly wall: string;
}

type Triangle = readonly [Vec2, Vec2, Vec2];

/** Decor hangs no lower than this under the ceiling (m), well above anyone's head. */
export const CEILING_DROP_M = 0.45;

const WHITE = "#ECE9E2";
const LAMP = "#FFF6DC";
const METAL = "#7C818A";

/** What each style does to the ceiling's colors: a shade to lean to, and how far. */
const CASTS: Partial<Record<StyleId, readonly [string, number]>> = {
  sketch: ["#EFE9D8", 0.6],
  storybook: ["#3A2A1E", 0.4],
  noir: ["#15151A", 0.45],
  cyber: ["#140A2E", 0.65],
};

/** A small repeatable random source seeded by a room's id. */
function seeded(id: string): () => number {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 2 ** 32;
  };
}

function trianglesOf(m: PlanMesh): Triangle[] {
  const at = (i: number): Vec2 => [m.positions[i * 2] ?? 0, m.positions[i * 2 + 1] ?? 0];
  const out: Triangle[] = [];
  for (let t = 0; t + 2 < m.indices.length; t += 3)
    out.push([at(m.indices[t] ?? 0), at(m.indices[t + 1] ?? 0), at(m.indices[t + 2] ?? 0)]);
  return out;
}

const side = (a: Vec2, b: Vec2, p: Vec2): number =>
  (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

/** The part of a rectangle inside a triangle (Sutherland-Hodgman). */
function clip(rect: readonly Vec2[], tri: Triangle): Vec2[] {
  const turn = Math.sign(side(tri[0], tri[1], tri[2]));
  let poly: readonly Vec2[] = rect;
  const [p0, p1, p2] = tri;
  for (const [a, b] of [
    [p0, p1],
    [p1, p2],
    [p2, p0],
  ] as const) {
    const next: Vec2[] = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length] ?? p;
      const [dp, dq] = [side(a, b, p) * turn, side(a, b, q) * turn];
      if (dp >= 0) next.push(p);
      if (dp >= 0 !== dq >= 0) {
        const t = dp / (dp - dq);
        next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    });
    poly = next;
  }
  return [...poly];
}

const rect = (x0: number, z0: number, x1: number, z1: number): Vec2[] => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];

/** True when the whole disc of radius `r` at `p` lies in the room. */
function clear(p: Vec2, r: number, tris: readonly Triangle[]): boolean {
  const inside = (q: Vec2): boolean =>
    tris.some((t) => {
      const s = [side(t[0], t[1], q), side(t[1], t[2], q), side(t[2], t[0], q)];
      return s.every((v) => v >= -1e-9) || s.every((v) => v <= 1e-9);
    });
  return [0, 1, 2, 3, 4, 5, 6, 7].every((i) =>
    inside([p[0] + r * Math.cos((i * Math.PI) / 4), p[1] + r * Math.sin((i * Math.PI) / 4)]),
  );
}

/** Collects colored triangles. */
class Paint {
  readonly positions: number[] = [];
  readonly colors: number[] = [];

  /** A flat convex shape at height `y`. */
  flat(poly: readonly Vec2[], y: number, color: THREE.Color): void {
    for (let i = 1; i + 1 < poly.length; i += 1)
      for (const p of [poly[0], poly[i], poly[i + 1]] as Vec2[]) {
        this.positions.push(p[0], y, p[1]);
        this.colors.push(color.r, color.g, color.b);
      }
  }

  /** A solid shape, its sides darker than its underside so it reads without light. */
  solid(shape: THREE.BufferGeometry, at: THREE.Vector3, color: THREE.Color, turn = 0): void {
    const g = shape.toNonIndexed();
    g.rotateY(turn);
    g.translate(at.x, at.y, at.z);
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    for (let i = 0; i < p.count; i += 1) {
      const k = n.getY(i) < -0.5 ? 1 : 0.78 + 0.1 * Math.abs(n.getX(i));
      this.positions.push(p.getX(i), p.getY(i), p.getZ(i));
      this.colors.push(color.r * k, color.g * k, color.b * k);
    }
    g.dispose();
    shape.dispose();
  }
}

/** The colors of one room's ceiling under a style. */
function colorsFor(room: CeilingRoom, style: StyleId) {
  const cast = CASTS[style];
  const styled = (c: THREE.Color): THREE.Color => {
    if (style === "noir") c.setScalar(c.r * 0.3 + c.g * 0.6 + c.b * 0.1);
    return cast ? c.lerp(new THREE.Color(cast[0]), cast[1]) : c;
  };
  const floor = new THREE.Color(room.floor);
  // Mostly the walls' hue, a touch darker; the trim takes the floor's.
  const base = new THREE.Color(WHITE).lerp(new THREE.Color(room.wall), 0.7).multiplyScalar(0.94);
  return {
    base: styled(base.clone()),
    line: styled(base.clone().lerp(floor, 0.65).multiplyScalar(0.88)),
    lamp: new THREE.Color(style === "noir" ? "#D8D8D8" : LAMP),
    metal: styled(new THREE.Color(METAL)),
  };
}

/** Beams over warm floors, a tile grid over cool ones, coffers over the rest. */
function pattern(floor: string): { step: number; width: number; both: boolean } {
  const c = new THREE.Color(floor).convertLinearToSRGB();
  if (c.r - c.b > 0.1) return { step: 1.5, width: 0.16, both: false };
  if (c.b - c.r > 0.02) return { step: 1.2, width: 0.035, both: true };
  return { step: 2.4, width: 0.12, both: true };
}

interface Bounds {
  readonly min: Vec2;
  readonly max: Vec2;
}

function boundsOf(tris: readonly Triangle[]): Bounds {
  const xs = tris.flatMap((t) => t.map((p) => p[0]));
  const zs = tris.flatMap((t) => t.map((p) => p[1]));
  return { min: [Math.min(...xs), Math.min(...zs)], max: [Math.max(...xs), Math.max(...zs)] };
}

/** Evenly spaced offsets that center a grid of about `step` over `from`..`to`. */
function spread(from: number, to: number, step: number): number[] {
  const n = Math.max(1, Math.round((to - from) / step));
  return Array.from({ length: n }, (_, i) => from + ((i + 0.5) * (to - from)) / n);
}

function stripes(paint: Paint, tris: readonly Triangle[], b: Bounds, y: number, room: CeilingRoom) {
  const { step, width, both } = pattern(room.floor);
  const lines: Vec2[][] = [];
  const longX = b.max[0] - b.min[0] >= b.max[1] - b.min[1];
  const half = width / 2;
  // Beams cross the shorter way; a grid runs both ways.
  if (both || longX)
    for (const x of spread(b.min[0], b.max[0], step))
      lines.push(rect(x - half, b.min[1], x + half, b.max[1]));
  if (both || !longX)
    for (const z of spread(b.min[1], b.max[1], step))
      lines.push(rect(b.min[0], z - half, b.max[0], z + half));
  return (color: THREE.Color): void => {
    for (const line of lines)
      for (const tri of tris) {
        const part = clip(line, tri);
        if (part.length > 2) paint.flat(part, y, color);
      }
  };
}

type Fitting = (paint: Paint, at: Vec2, y: number, c: ReturnType<typeof colorsFor>) => void;

const v = (at: Vec2, y: number): THREE.Vector3 => new THREE.Vector3(at[0], y, at[1]);

const panel: Fitting = (paint, at, y, c) => {
  paint.solid(new THREE.BoxGeometry(1.0, 0.03, 0.5), v(at, y - 0.02), c.metal);
  paint.solid(new THREE.BoxGeometry(0.9, 0.02, 0.4), v(at, y - 0.04), c.lamp);
};
const dome: Fitting = (paint, at, y, c) => {
  paint.solid(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 16), v(at, y - 0.025), c.metal);
  paint.solid(new THREE.CylinderGeometry(0.24, 0.16, 0.06, 16), v(at, y - 0.07), c.lamp);
};
const pendant: Fitting = (paint, at, y, c) => {
  paint.solid(new THREE.BoxGeometry(0.02, 0.22, 0.02), v(at, y - 0.11), c.metal);
  paint.solid(new THREE.CylinderGeometry(0.08, 0.26, 0.16, 16), v(at, y - 0.3), c.line);
  paint.solid(new THREE.CylinderGeometry(0.19, 0.19, 0.02, 16), v(at, y - 0.39), c.lamp);
};
const fan: Fitting = (paint, at, y, c) => {
  paint.solid(new THREE.BoxGeometry(0.04, 0.2, 0.04), v(at, y - 0.1), c.metal);
  paint.solid(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 12), v(at, y - 0.24), c.metal);
  for (let i = 0; i < 2; i += 1)
    paint.solid(
      new THREE.BoxGeometry(1.2, 0.015, 0.14),
      v(at, y - 0.22),
      c.line,
      (i * Math.PI) / 2,
    );
  paint.solid(new THREE.CylinderGeometry(0.08, 0.05, 0.05, 12), v(at, y - 0.31), c.lamp);
};
const vent: Fitting = (paint, at, y, c) => {
  paint.solid(new THREE.BoxGeometry(0.55, 0.02, 0.55), v(at, y - 0.015), c.base);
  for (const dz of [-0.16, -0.05, 0.06, 0.17])
    paint.solid(
      new THREE.BoxGeometry(0.45, 0.015, 0.05),
      v([at[0], at[1] + dz], y - 0.03),
      c.metal,
    );
};

function fittings(
  paint: Paint,
  tris: readonly Triangle[],
  b: Bounds,
  y: number,
  room: CeilingRoom,
  c: ReturnType<typeof colorsFor>,
): void {
  const rnd = seeded(room.slab.roomId);
  const lamp = [panel, dome, pendant][Math.floor(rnd() * 3)] ?? dome;
  const spots = spread(b.min[0], b.max[0], 3.6)
    .flatMap((x) => spread(b.min[1], b.max[1], 3.6).map((z): Vec2 => [x, z]))
    .filter((p) => clear(p, 0.55, tris));
  // At most one odd piece to a room, and only where lamps are left over.
  const odd = spots.length > 1 && rnd() < 0.5 ? Math.floor(rnd() * spots.length) : -1;
  const extra = rnd() < 0.5 ? fan : vent;
  spots.forEach((p, i) => {
    (i === odd ? extra : lamp)(paint, p, y, c);
  });
}

/** The ceiling of one floor at height `y`. */
export function ceilingMesh(rooms: readonly CeilingRoom[], y: number, style: StyleId): THREE.Mesh {
  const paint = new Paint();
  for (const room of rooms) {
    const tris = trianglesOf(room.slab);
    if (tris.length === 0) continue;
    const c = colorsFor(room, style);
    const b = boundsOf(tris);
    for (const tri of tris) paint.flat(tri, y, c.base);
    stripes(paint, tris, b, y - 0.006, room)(c.line);
    fittings(paint, tris, b, y, room, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(paint.positions, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(paint.colors, 3));
  // Unlit: a ceiling faces away from the sun and would otherwise come out near black.
  const mesh = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  );
  mesh.name = "ceiling";
  return mesh;
}
