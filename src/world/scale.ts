import {
  distanceToSegment,
  pixelToPlan,
  type BuildingSpec,
  type DoorSpec,
  type FloorSpec,
  type Vec2,
} from "../core";
import { solidifyClosedRooms } from "./closed-rooms";
import { WORLD_CONFIG, type WorldConfig } from "./config";

/** The world scale `k` of a building and how it was found (doc 07 §1a). */
export interface WorldScale {
  /** Factor applied to every horizontal plan length (1 … `maxWorldScale`). */
  readonly k: number;
  /** `override` when `BuildingSpec.worldScale` set it. */
  readonly source: "auto" | "override";
  /** 10th percentile of corridor typical widths, plan meters; undefined without corridors. */
  readonly corridorWidthM: number | undefined;
  /** Median single-door width, plan meters (`BuildingSpec.doorWidthM` without single doors). */
  readonly doorWidthM: number;
}

const scaleMemo = new WeakMap<BuildingSpec, WeakMap<WorldConfig, WorldScale>>();
const gameMemo = new WeakMap<BuildingSpec, WeakMap<WorldConfig, BuildingSpec>>();
const gameSpecs = new WeakSet<BuildingSpec>();

function memo<T>(
  store: WeakMap<BuildingSpec, WeakMap<WorldConfig, T>>,
  spec: BuildingSpec,
  config: WorldConfig,
  make: () => T,
): T {
  let byConfig = store.get(spec);
  if (!byConfig) {
    byConfig = new WeakMap();
    store.set(spec, byConfig);
  }
  let value = byConfig.get(config);
  if (value === undefined) {
    value = make();
    byConfig.set(config, value);
  }
  return value;
}

/**
 * Derives the building's world scale (doc 07 §1a): one factor so the narrowest corridors are
 * ≥ `corridorPersonWidths` and doors ≥ `doorPersonWidths` person widths, clamped to
 * [1, `maxWorldScale`]. `BuildingSpec.worldScale` replaces the derived value. Pure, memoized.
 */
export function resolveWorldScale(
  spec: BuildingSpec,
  config: WorldConfig = WORLD_CONFIG,
): WorldScale {
  return memo(scaleMemo, spec, config, () => deriveWorldScale(spec, config));
}

function deriveWorldScale(spec: BuildingSpec, config: WorldConfig): WorldScale {
  const clamp = (v: number) => Math.min(Math.max(v, 1), config.maxWorldScale);
  const corridorWidthM = percentile(
    spec.floors.flatMap((f) =>
      f.rooms
        .filter((r) => r.type === "corridor")
        .map((r) => corridorTypicalWidth(polygonInPlan(f, r.polygon), config.corridorSampleM))
        .filter((w): w is number => w !== undefined),
    ),
    0.1,
  );
  const singles = spec.floors.flatMap((f) =>
    f.doors.filter((d) => d.kind === "single").map((d) => d.widthPx * f.transform.metersPerPixel),
  );
  const doorWidthM = percentile(singles, 0.5) ?? spec.doorWidthM;
  const person = config.personWidthM;
  const derived = clamp(
    Math.max(
      1,
      corridorWidthM === undefined ? 1 : (config.corridorPersonWidths * person) / corridorWidthM,
      (config.doorPersonWidths * person) / doorWidthM,
    ),
  );
  return spec.worldScale === undefined
    ? { k: derived, source: "auto", corridorWidthM, doorWidthM }
    : { k: clamp(spec.worldScale), source: "override", corridorWidthM, doorWidthM };
}

function polygonInPlan(floor: FloorSpec, polygon: readonly Vec2[]): Vec2[] {
  return polygon.map((p) => pixelToPlan(floor.transform, p));
}

/** Nearest-rank percentile (lower), undefined for an empty list. */
function percentile(values: readonly number[], q: number): number | undefined {
  if (values.length === 0) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(q * (sorted.length - 1))];
}

/**
 * Typical width of a corridor polygon (plan meters): 2 × the median distance to the outline
 * along its medial axis, sampled on a grid of `step`. Ridge samples are refined to the tent
 * peak between their neighbors, so a straight corridor measures its true width.
 */
export function corridorTypicalWidth(polygon: readonly Vec2[], step: number): number | undefined {
  if (polygon.length < 3) return undefined;
  const xs = polygon.map((p) => p[0]);
  const zs = polygon.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const z0 = Math.min(...zs);
  const w = Math.max(1, Math.ceil((Math.max(...xs) - x0) / step));
  const h = Math.max(1, Math.ceil((Math.max(...zs) - z0) / step));
  const dt = distanceField(polygon, [x0, z0], w, h, step);
  const ridge = ridgeValues(dt, w, h, step);
  const median = percentile(ridge, 0.5);
  return median === undefined ? undefined : 2 * median;
}

/** Distance from each sample to the outline, 0 outside the polygon. */
function distanceField(
  polygon: readonly Vec2[],
  origin: Vec2,
  w: number,
  h: number,
  step: number,
): Float32Array {
  const dt = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const z = origin[1] + (y + 0.5) * step;
    const crossings = rowCrossings(polygon, z);
    for (let x = 0; x < w; x++) {
      const px = origin[0] + (x + 0.5) * step;
      if (!insideRow(crossings, px)) continue;
      let best = Infinity;
      for (let i = 0; i < polygon.length; i++) {
        const a = polygon[i] ?? [0, 0];
        const b = polygon[(i + 1) % polygon.length] ?? a;
        best = Math.min(best, distanceToSegment([px, z], a, b));
      }
      dt[y * w + x] = best;
    }
  }
  return dt;
}

/** Sorted x positions where the outline crosses the horizontal line at `z`. */
function rowCrossings(polygon: readonly Vec2[], z: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i] ?? [0, 0];
    const b = polygon[(i + 1) % polygon.length] ?? a;
    if (a[1] > z !== b[1] > z) out.push(a[0] + ((z - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
  }
  return out.sort((p, q) => p - q);
}

function insideRow(crossings: readonly number[], x: number): boolean {
  let n = 0;
  for (const c of crossings) if (c < x) n++;
  return n % 2 === 1;
}

/** Medial-axis samples: local maxima along x or z, refined to the tent peak. */
function ridgeValues(dt: Float32Array, w: number, h: number, step: number): number[] {
  const out: number[] = [];
  const peak = (a: number, c: number, b: number): number | undefined =>
    a > 0 && b > 0 && a <= c && b <= c ? c + Math.min(Math.abs(a - b) / 2, step / 2) : undefined;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const c = dt[i] ?? 0;
      if (c <= 0) continue;
      const v = peak(dt[i - 1] ?? 0, c, dt[i + 1] ?? 0) ?? peak(dt[i - w] ?? 0, c, dt[i + w] ?? 0);
      if (v !== undefined) out.push(v);
    }
  }
  return out;
}

/**
 * The building in game space (doc 03 §1, doc 07 §1a): every floor transform multiplied by `k`,
 * wall thickness kept in real meters, and doors still narrower than `doorPersonWidths` widened in
 * place. Derived only, never persisted. Memoized; a game spec passed in is returned unchanged.
 */
export function toGameSpec(spec: BuildingSpec, config: WorldConfig = WORLD_CONFIG): BuildingSpec {
  if (gameSpecs.has(spec)) return spec;
  return memo(gameMemo, spec, config, () => {
    const { k } = resolveWorldScale(spec, config);
    const target = config.doorPersonWidths * config.personWidthM;
    const game: BuildingSpec = {
      ...spec,
      floors: spec.floors.map((f) => scaleFloor(solidifyClosedRooms(f), k, target)),
    };
    gameSpecs.add(game);
    return game;
  });
}

function scaleFloor(floor: FloorSpec, k: number, targetM: number): FloorSpec {
  const t = floor.transform;
  const walls = floor.walls.map((w) => ({ ...w, thicknessPx: w.thicknessPx / k }));
  const scaled: FloorSpec = {
    ...floor,
    transform: {
      ...t,
      metersPerPixel: t.metersPerPixel * k,
      translateM: [t.translateM[0] * k, t.translateM[1] * k],
    },
    walls,
  };
  const targetPx = targetM / scaled.transform.metersPerPixel;
  return { ...scaled, doors: scaled.doors.map((d) => widenDoor(scaled, d, targetPx)) };
}

/** Half-width the door may grow to on each side (pixels), or undefined when unlimited. */
interface SideLimits {
  readonly left: number;
  readonly right: number;
}

/**
 * Widens a door narrower than `targetPx` symmetrically about its center, staying inside its host
 * walls' ends (minus their thickness) and clear of neighboring doors on the same wall.
 */
export function widenDoor(floor: FloorSpec, door: DoorSpec, targetPx: number): DoorSpec {
  if (door.widthPx >= targetPx) return door;
  const limits = sideLimits(floor, door, targetPx);
  const half = Math.max(door.widthPx / 2, Math.min(targetPx / 2, limits.left, limits.right));
  const widthPx = 2 * half;
  if (widthPx <= door.widthPx) return door;
  const grow = widthPx / door.widthPx;
  return {
    ...door,
    widthPx,
    ...(door.leafLengthPx === undefined ? {} : { leafLengthPx: door.leafLengthPx * grow }),
  };
}

function sideLimits(floor: FloorSpec, door: DoorSpec, targetPx: number): SideLimits {
  const dir: Vec2 = [Math.cos(door.wallAngleRad), Math.sin(door.wallAngleRad)];
  const along = (p: Vec2) => (p[0] - door.center[0]) * dir[0] + (p[1] - door.center[1]) * dir[1];
  const across = (p: Vec2) =>
    Math.abs((p[0] - door.center[0]) * dir[1] - (p[1] - door.center[1]) * dir[0]);
  let left = Infinity;
  let right = Infinity;
  const hosts = floor.walls.filter((w) => door.hostWallIds.includes(w.id));
  if (hosts.length > 0) {
    const thick = Math.max(...hosts.map((w) => w.thicknessPx));
    const ts = hosts.flatMap((w) => [along(w.a), along(w.b)]);
    left = -Math.min(...ts) - thick;
    right = Math.max(...ts) - thick;
  }
  const near = Math.max(1, ...hosts.map((w) => w.thicknessPx)) * 2;
  for (const other of floor.doors) {
    if (other.id === door.id || !sameWall(door, other, across(other.center), near)) continue;
    const d = along(other.center);
    const room = other.widthPx < targetPx ? Math.abs(d) / 2 : Math.abs(d) - other.widthPx / 2;
    if (d < 0) left = Math.min(left, room);
    else right = Math.min(right, room);
  }
  return { left, right };
}

function sameWall(door: DoorSpec, other: DoorSpec, acrossPx: number, nearPx: number): boolean {
  if (other.hostWallIds.some((id) => door.hostWallIds.includes(id))) return true;
  const turn = Math.abs(other.wallAngleRad - door.wallAngleRad);
  const parallel = Math.min(turn, Math.PI - turn) < 0.1;
  return parallel && acrossPx < nearPx;
}
