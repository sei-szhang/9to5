import { distanceToSegment, polygonContains, type Vec2 } from "../core";

/** A wall piece as a capsule: segment plus half thickness. */
interface Capsule {
  readonly a: Vec2;
  readonly b: Vec2;
  readonly half: number;
}

/** Solid polygon (an obstacle). */
interface Solid {
  readonly polygon: readonly Vec2[];
}

/**
 * Exact blocking geometry of a floor: wall pieces (split at open doors), obstacles
 * and a bar across every outside door. Used for clearance and collision instead of the
 * cell raster, which overstates walls by up to half a cell (SCR-016, D-035).
 */
export class CollisionGeometry {
  private readonly buckets = new Map<number, number[]>();
  private readonly shapes: (Capsule | Solid)[] = [];
  /** Bounding box of each shape, to skip those that cannot be the nearest one. */
  private readonly boxes: Box[] = [];
  /** Last query that measured each shape, and the number of queries so far. */
  private readonly seenBy: number[] = [];
  private queries = 0;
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
    // Walks the buckets in place: this runs nine times per navigation cell when a floor is built.
    const query = ++this.queries;
    // A bound at or below zero still has to find the shapes the point is inside of.
    const span = Math.max(maxM, 0);
    const x0 = Math.floor((p[0] - span) / this.bucketM);
    const x1 = Math.floor((p[0] + span) / this.bucketM);
    const z0 = Math.floor((p[1] - span) / this.bucketM);
    const z1 = Math.floor((p[1] + span) / this.bucketM);
    for (let z = z0; z <= z1; z += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const list = this.buckets.get(bucketKey(x, z));
        if (!list) continue;
        for (const i of list) {
          // A shape spans several buckets; measure it once per query.
          if (this.seenBy[i] === query) continue;
          this.seenBy[i] = query;
          const shape = this.shapes[i];
          const box = this.boxes[i];
          // A shape is never closer than its box, so most need no exact distance.
          if (!shape || !box || !boxCloserThan(box, p, best)) continue;
          const d = "half" in shape ? capsuleDistance(shape, p) : solidDistance(shape.polygon, p);
          if (d < best) best = d;
        }
      }
    }
    return best;
  }

  private add(shape: Capsule | Solid, points: readonly Vec2[], pad: number): void {
    const index = this.shapes.length;
    this.shapes.push(shape);
    this.seenBy.push(0);
    const xs = points.map((p) => p[0]);
    const zs = points.map((p) => p[1]);
    const box: Box = {
      minX: Math.min(...xs) - pad,
      maxX: Math.max(...xs) + pad,
      minZ: Math.min(...zs) - pad,
      maxZ: Math.max(...zs) + pad,
    };
    this.boxes.push(box);
    const x0 = Math.floor(box.minX / this.bucketM);
    const x1 = Math.floor(box.maxX / this.bucketM);
    const z0 = Math.floor(box.minZ / this.bucketM);
    const z1 = Math.floor(box.maxZ / this.bucketM);
    for (let z = z0; z <= z1; z += 1)
      for (let x = x0; x <= x1; x += 1) {
        const key = bucketKey(x, z);
        const list = this.buckets.get(key);
        if (list) list.push(index);
        else this.buckets.set(key, [index]);
      }
  }
}

interface Box {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** True when a shape inside `box` could have a signed distance from `p` below `d`. */
function boxCloserThan(box: Box, p: Vec2, d: number): boolean {
  const dx = Math.max(box.minX - p[0], p[0] - box.maxX, 0);
  const dz = Math.max(box.minZ - p[1], p[1] - box.maxZ, 0);
  if (dx === 0 && dz === 0) return true;
  return d > 0 && dx * dx + dz * dz < d * d;
}

/**
 * As `distanceToSegment(p, a, b) - half`, without building the closest point: walls are nearly
 * every shape of a floor, and building floors spends most of its time here.
 */
function capsuleDistance({ a, b, half }: Capsule, p: Vec2): number {
  const abx = b[0] - a[0];
  const abz = b[1] - a[1];
  const len2 = abx * abx + abz * abz;
  const along = len2 === 0 ? 0 : ((p[0] - a[0]) * abx + (p[1] - a[1]) * abz) / len2;
  const t = Math.min(Math.max(along, 0), 1);
  const dx = p[0] - (a[0] + abx * t);
  const dz = p[1] - (a[1] + abz * t);
  return Math.sqrt(dx * dx + dz * dz) - half;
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
