import {
  polygonContains,
  type ImporterConfig,
  type PoiKind,
  type RoomType,
  type Vec2,
} from "../../core";
import { componentMask, labelComponents, type Component } from "../lib/components";
import { distanceTransform } from "../lib/distance";
import { createMask, fillPolygon } from "../lib/mask";
import type {
  Badge,
  Mask,
  ObstacleDraft,
  OverlayRegion,
  RestrictedRegion,
  RoomDraft,
  StageContext,
} from "../types";
import type { DoorFound } from "./s06-doors";
import type { OccupancyOutput } from "./s08-occupancy";
import { roomPolygon } from "./room-holes";

/** Holes smaller than this (columns, shafts) stay inside a room's outline. */
const MIN_HOLE_M2 = 2;

/** Inputs of S9. */
export interface RoomsInput {
  readonly occupancy: OccupancyOutput;
  readonly overlays: readonly OverlayRegion[];
  readonly restricted: readonly RestrictedRegion[];
  readonly badges: readonly Badge[];
  readonly obstacles: readonly ObstacleDraft[];
  readonly doors: readonly DoorFound[];
  readonly metersPerPixel: number;
}

/** Output of S9. */
export interface RoomsOutput {
  readonly rooms: RoomDraft[];
  /** Room index + 1 per pixel (0 = not in a room). */
  readonly labels: Int32Array;
  /** Per overlay: the room it lies in (most overlap), or undefined. */
  readonly overlayRooms: (number | undefined)[];
  /** Per badge: the room it belongs to, or undefined. */
  readonly badgeRooms: (number | undefined)[];
}

const RESTRICTED_MIN_IOU = 0.6;
const STAIR_MIN_SHARE = 0.3;
const CORRIDOR_MIN_DOORS = 3;
const CORRIDOR_MIN_ELONGATION = 3;
const OFFICE_MAX_AREA_M2 = 20;
const DOOR_PROBE_PX = 4;
const BADGE_SEARCH_PX = 10;

/** S9 — rooms from the closed occupancy grid (doc 05 S9). */
export function detectRooms(
  input: RoomsInput,
  config: ImporterConfig,
  ctx: StageContext,
): RoomsOutput {
  const { occupancy: occ } = input;
  const { width, height } = occ.blocked;
  const free = createMask(width, height);
  for (let i = 0; i < free.data.length; i += 1) {
    free.data[i] = !occ.blocked.data[i] && !occ.outside.data[i] ? 1 : 0;
  }
  const minAreaPx = config.minRoomAreaM2 / (input.metersPerPixel * input.metersPerPixel);
  // The inside of a column, pier or lift shaft outline is solid, not a room (D-062).
  const solid = solidMask(width, height, input.obstacles);
  const comps = labelComponents(free, 4).components.filter(
    (c) => c.area >= minAreaPx && overlapCount(c, solid) < 0.6 * c.area,
  );
  const labels = new Int32Array(width * height);
  comps.forEach((c, k) => {
    for (const p of c.pixels) labels[p] = k + 1;
  });
  const overlayMasks = input.overlays.map((o) => polygonMask(width, height, o.polygon));
  const overlayRooms = overlayMasks.map((m) => bestRoom(m, labels, comps.length));
  const badgeRooms = input.badges.map((b) => roomAt(labels, width, height, b));
  const doorCounts = countDoors(input.doors, labels, width, height, comps.length);
  const stairs = stairMask(width, height, input.obstacles);
  const restrictedMasks = input.restricted.map((r) =>
    areaMask(polygonMask(width, height, r.polygon)),
  );
  const rooms = comps.map((c, k) => {
    const features: RoomFeatures = {
      component: c,
      index: k,
      imageWidth: width,
      overlayMasks,
      overlays: input.overlays,
      badgeIndices: indicesOf(badgeRooms, k),
      doorCount: doorCounts[k] ?? 0,
      stairs,
      restrictedMasks,
    };
    return buildRoom(features, input, config, occ.leaking);
  });
  ctx.debugLayer("rooms", { width, height, data: labelsLayer(labels) });
  return { rooms, labels, overlayRooms, badgeRooms };
}

interface RoomFeatures {
  readonly component: Component;
  readonly index: number;
  readonly imageWidth: number;
  readonly overlayMasks: readonly Mask[];
  readonly overlays: readonly OverlayRegion[];
  readonly badgeIndices: readonly number[];
  readonly doorCount: number;
  readonly stairs: Mask;
  readonly restrictedMasks: readonly AreaMask[];
}

/** A mask with its set-pixel count. */
interface AreaMask extends Mask {
  readonly area: number;
}

function areaMask(m: Mask): AreaMask {
  let area = 0;
  for (const v of m.data) area += v;
  return { ...m, area };
}

function buildRoom(
  f: RoomFeatures,
  input: RoomsInput,
  config: ImporterConfig,
  leaking: boolean,
): RoomDraft {
  const c = f.component;
  const minHolePx = MIN_HOLE_M2 / (input.metersPerPixel * input.metersPerPixel);
  const polygon = roomPolygon(c, f.imageWidth, config.rdpEpsilonPx, minHolePx);
  const pole = poleOf(c, f.imageWidth);
  const restricted = input.restricted.some(
    (r, i) =>
      polygonContains(r.polygon, pole) ||
      iou(c, f.restrictedMasks[i] ?? areaMask(f.stairs)) >= RESTRICTED_MIN_IOU,
  );
  const coverage = f.overlayMasks.map((m) => overlapCount(c, m) / c.area);
  const best = argMax(coverage);
  const bookable = best !== undefined && (coverage[best] ?? 0) >= config.bookableRoomCoverage;
  const kinds = f.badgeIndices.map((i) => input.badges[i]?.kind ?? "unknown");
  const areaM2 = c.area * input.metersPerPixel * input.metersPerPixel;
  const perimeter = perimeterOf(polygon);
  const suggestedType = suggestRoomType(
    {
      bookable,
      kinds,
      areaM2,
      doorCount: f.doorCount,
      elongation: (perimeter * perimeter) / (4 * Math.PI * c.area),
      stairShare: overlapCount(c, f.stairs) / c.area,
    },
    [],
  );
  return {
    polygon,
    areaPx: c.area,
    pole,
    restricted,
    bookable,
    overlayIndex: bookable ? best : undefined,
    badgeIndices: f.badgeIndices,
    doorCount: f.doorCount,
    areaM2,
    elongation: (perimeter * perimeter) / (4 * Math.PI * c.area),
    stairShare: overlapCount(c, f.stairs) / c.area,
    suggestedType,
    confidence: leaking ? 0.4 : 0.8,
  };
}

/** Features used for the type suggestion (doc 05 S9 step 5). */
export interface TypeFeatures {
  readonly bookable: boolean;
  readonly kinds: readonly PoiKind[];
  readonly areaM2: number;
  readonly doorCount: number;
  readonly elongation: number;
  readonly stairShare: number;
}

const TYPE_RULES: readonly ((f: TypeFeatures, text: string) => RoomType | undefined)[] = [
  (_f, t) => (/CONF|CONFERENCE|HUDDLE|MEETING|BOARD/i.test(t) ? "conference" : undefined),
  (f, t) =>
    (f.bookable && f.kinds.includes("workstation")) || /HOTEL|DESK/i.test(t)
      ? "hoteling"
      : undefined,
  (f) => (f.bookable ? "conference" : undefined),
  (f) => (f.kinds.includes("restroom") ? "restroom" : undefined),
  (f) => (f.kinds.includes("food") || f.kinds.includes("appliance") ? "kitchen" : undefined),
  (f) => (f.kinds.includes("printer") ? "copy" : undefined),
  (f) => (f.kinds.includes("mail") ? "mail" : undefined),
  (_f, t) => (/\bIT\b|SERVER|SRV/i.test(t) ? "it" : undefined),
  (f) => (f.stairShare >= STAIR_MIN_SHARE ? "stair" : undefined),
  (f) => (f.kinds.filter((k) => k === "workstation").length >= 2 ? "open-work" : undefined),
  (f) =>
    f.doorCount >= CORRIDOR_MIN_DOORS && f.elongation > CORRIDOR_MIN_ELONGATION
      ? "corridor"
      : undefined,
  (f) => (f.areaM2 < OFFICE_MAX_AREA_M2 ? "office" : undefined),
];

/** Room type suggestion: first matching rule of doc 05 S9 step 5 wins. */
export function suggestRoomType(f: TypeFeatures, texts: readonly string[]): RoomType {
  const text = texts.join(" ");
  for (const rule of TYPE_RULES) {
    const t = rule(f, text);
    if (t) return t;
  }
  return "unknown";
}

function polygonMask(width: number, height: number, polygon: readonly Vec2[]): Mask {
  const m = createMask(width, height);
  fillPolygon(m, polygon);
  return m;
}

function stairMask(width: number, height: number, obstacles: readonly ObstacleDraft[]): Mask {
  const m = createMask(width, height);
  for (const o of obstacles) if (o.kind === "stair-treads") fillPolygon(m, o.polygon);
  return m;
}

function solidMask(width: number, height: number, obstacles: readonly ObstacleDraft[]): Mask {
  const m = createMask(width, height);
  for (const o of obstacles)
    if (o.kind === "column" || o.kind === "shaft") fillPolygon(m, o.polygon);
  return m;
}

function overlapCount(c: Component, m: Mask): number {
  let n = 0;
  for (const p of c.pixels) if (m.data[p]) n += 1;
  return n;
}

function iou(c: Component, m: AreaMask): number {
  const inter = overlapCount(c, m);
  const union = c.area + m.area - inter;
  return union > 0 ? inter / union : 0;
}

function argMax(values: readonly number[]): number | undefined {
  let best: number | undefined;
  values.forEach((v, i) => {
    if (v > 0 && (best === undefined || v > (values[best] ?? 0))) best = i;
  });
  return best;
}

function bestRoom(m: Mask, labels: Int32Array, roomCount: number): number | undefined {
  const counts = new Array<number>(roomCount).fill(0);
  for (let i = 0; i < m.data.length; i += 1) {
    const l = labels[i] ?? 0;
    if (m.data[i] && l > 0) counts[l - 1] = (counts[l - 1] ?? 0) + 1;
  }
  return argMax(counts);
}

/** Room under the badge center; else the nearest room within the badge radius plus a margin. */
function roomAt(labels: Int32Array, w: number, h: number, b: Badge): number | undefined {
  const cx = Math.round(b.center[0] - 0.5);
  const cy = Math.round(b.center[1] - 0.5);
  const r = Math.ceil(b.radius + BADGE_SEARCH_PX);
  let best: number | undefined;
  let bestD = Infinity;
  for (let y = Math.max(0, cy - r); y <= Math.min(h - 1, cy + r); y += 1) {
    for (let x = Math.max(0, cx - r); x <= Math.min(w - 1, cx + r); x += 1) {
      const l = labels[y * w + x] ?? 0;
      const d = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (l > 0 && d < bestD && d <= r * r) {
        bestD = d;
        best = l - 1;
      }
    }
  }
  return best;
}

function countDoors(
  doors: readonly DoorFound[],
  labels: Int32Array,
  w: number,
  h: number,
  roomCount: number,
): number[] {
  const counts = new Array<number>(roomCount).fill(0);
  for (const d of doors) {
    const nx = -Math.sin(d.wallAngleRad);
    const ny = Math.cos(d.wallAngleRad);
    const t = Math.max(...d.hosts.map((x) => x.thickness), 2) / 2 + DOOR_PROBE_PX;
    const seen = new Set<number>();
    for (const s of [1, -1]) {
      const x = Math.floor(d.center[0] + s * nx * t);
      const y = Math.floor(d.center[1] + s * ny * t);
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const l = labels[y * w + x] ?? 0;
      if (l > 0) seen.add(l - 1);
    }
    for (const k of seen) counts[k] = (counts[k] ?? 0) + 1;
  }
  return counts;
}

function indicesOf(rooms: readonly (number | undefined)[], k: number): number[] {
  const out: number[] = [];
  rooms.forEach((r, i) => {
    if (r === k) out.push(i);
  });
  return out;
}

/** Pole of inaccessibility on the pixel grid: the cell farthest from the room boundary. */
function poleOf(c: Component, imageWidth: number): Vec2 {
  const m = componentMask(c, imageWidth, 1);
  const dt = distanceTransform(m);
  let best = 0;
  for (let i = 1; i < dt.length; i += 1) if ((dt[i] ?? 0) > (dt[best] ?? 0)) best = i;
  const x = best % m.width;
  const y = (best - x) / m.width;
  return [x + m.x0 + 0.5, y + m.y0 + 0.5];
}

function perimeterOf(polygon: readonly Vec2[]): number {
  let p = 0;
  for (let i = 0; i < polygon.length; i += 1) {
    const a = polygon[i] ?? [0, 0];
    const b = polygon[(i + 1) % polygon.length] ?? a;
    p += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return p;
}

function labelsLayer(labels: Int32Array): Uint8Array {
  const out = new Uint8Array(labels.length);
  for (let i = 0; i < labels.length; i += 1) {
    const l = labels[i] ?? 0;
    out[i] = l === 0 ? 0 : 1 + ((l * 37) % 254);
  }
  return out;
}
