import { distanceToSegment, polygonContains, type Vec2 } from "../core";

/** A wall piece as a capsule: segment plus half thickness. */
interface Capsule {
  readonly a: Vec2;
  readonly b: Vec2;
  readonly half: number;
}

/** Solid polygon (obstacle, restricted room). */
interface Solid {
  readonly polygon: readonly Vec2[];
}

/**
 * Exact blocking geometry of a floor: wall pieces (split at open doors), obstacles, restricted
 * areas and a bar across every outside door. Used for clearance and collision instead of the
 * cell raster, which overstates walls by up to half a cell (SCR-016, D-035).
 */
export class CollisionGeometry {
  private readonly buckets = new Map<number, number[]>();
  private readonly shapes: (Capsule | Solid)[] = [];
  private readonly bucketM = 2;

  constructor(capsules: readonly Capsule[], solids: readonly Solid[]) {
    for (const c of capsules) this.add(c, [c.a, c.b], c.half);
    for (const s of solids) this.add(s, s.polygon, 0);
  }

  /**
   * Signed distance from `p` to the nearest blocking surface: positive in free space, negative
   * inside a wall or solid. Only shapes within `maxM` are considered; farther ones count as `maxM`.
   */
  distance(p: Vec2, maxM = 3): number {
    let best = maxM;
    for (const i of this.nearby(p, maxM)) {
      const shape = this.shapes[i];
      if (!shape) continue;
      const d =
        "half" in shape
          ? distanceToSegment(p, shape.a, shape.b) - shape.half
          : solidDistance(shape.polygon, p);
      if (d < best) best = d;
    }
    return best;
  }

  private add(shape: Capsule | Solid, points: readonly Vec2[], pad: number): void {
    const index = this.shapes.length;
    this.shapes.push(shape);
    const xs = points.map((p) => p[0]);
    const zs = points.map((p) => p[1]);
    const x0 = Math.floor((Math.min(...xs) - pad) / this.bucketM);
    const x1 = Math.floor((Math.max(...xs) + pad) / this.bucketM);
    const z0 = Math.floor((Math.min(...zs) - pad) / this.bucketM);
    const z1 = Math.floor((Math.max(...zs) + pad) / this.bucketM);
    for (let z = z0; z <= z1; z += 1)
      for (let x = x0; x <= x1; x += 1) {
        const key = bucketKey(x, z);
        const list = this.buckets.get(key);
        if (list) list.push(index);
        else this.buckets.set(key, [index]);
      }
  }

  private nearby(p: Vec2, r: number): Set<number> {
    const out = new Set<number>();
    const x0 = Math.floor((p[0] - r) / this.bucketM);
    const x1 = Math.floor((p[0] + r) / this.bucketM);
    const z0 = Math.floor((p[1] - r) / this.bucketM);
    const z1 = Math.floor((p[1] + r) / this.bucketM);
    for (let z = z0; z <= z1; z += 1)
      for (let x = x0; x <= x1; x += 1)
        for (const i of this.buckets.get(bucketKey(x, z)) ?? []) out.add(i);
    return out;
  }
}

function bucketKey(x: number, z: number): number {
  return (x + 4096) * 8192 + (z + 4096);
}

function solidDistance(polygon: readonly Vec2[], p: Vec2): number {
  let edge = Infinity;
  polygon.forEach((a, i) => {
    edge = Math.min(edge, distanceToSegment(p, a, polygon[(i + 1) % polygon.length] ?? a));
  });
  return polygonContains(polygon, p) ? -edge : edge;
}
