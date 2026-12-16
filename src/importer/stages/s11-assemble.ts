import {
  BUILDING_DEFAULTS,
  doorNearWall,
  polygonCentroid,
  type ClockPort,
  polygonContains,
  type BookableAreaSpec,
  type DoorSpec,
  type ObstacleSpec,
  type PoiSpec,
  type Rect,
  type RestrictedAreaSpec,
  type RoomSpec,
  type ScaleEstimate,
  type TextItem,
  type Vec2,
  type WallSpec,
} from "../../core";
import { analysisWarnings, type Analysis } from "../runner";
import type { ImportWarning, NonWall, StageId, WarningCode } from "../types";
import type { DoorFound } from "./s06-doors";
import type { WallSeg } from "./s05-walls";
import { suggestRoomType } from "./s09-rooms";
import type { RecognizedText } from "./s10-ocr";

/** A stairs or elevator stop proposed by S11 step 3; the editor links stops across floors. */
export interface ConnectorCandidate {
  readonly kind: "stairs" | "elevator";
  readonly position: Vec2;
  readonly poiId?: string;
  readonly obstacleId?: string;
  readonly direction?: "up" | "down";
  readonly confidence: number;
}

/** Diagnostics report of doc 05 (FR-IMP-15). */
export interface DiagnosticsReport {
  readonly image: { readonly width: number; readonly height: number; readonly hash: string };
  /** 2 when S0 upscaled the image; coordinates are in the normalized image. */
  readonly upscale: number;
  readonly timingsMs: Partial<Record<StageId, number>>;
  readonly counts: Readonly<Record<string, number>>;
  readonly meanConfidence: Readonly<Record<string, number>>;
  readonly scale: ScaleEstimate;
  readonly warnings: readonly ImportWarning[];
}

/**
 * The editable precursor of a `FloorSpec` (doc 05 §1): element arrays in `FloorSpec` shapes, in
 * normalized-image pixels, plus what the editor needs to review the import.
 */
export interface FloorDraft {
  readonly floorId: string;
  readonly source: {
    readonly imageHash: string;
    readonly widthPx: number;
    readonly heightPx: number;
    readonly crop?: Rect;
  };
  readonly scaleEstimate: ScaleEstimate;
  readonly walls: WallSpec[];
  readonly doors: DoorSpec[];
  readonly rooms: RoomSpec[];
  readonly pois: PoiSpec[];
  readonly obstacles: ObstacleSpec[];
  readonly bookableAreas: BookableAreaSpec[];
  readonly restrictedAreas: RestrictedAreaSpec[];
  readonly texts: TextItem[];
  readonly connectorCandidates: ConnectorCandidate[];
  readonly nonWalls: NonWall[];
  readonly legendSwatches: Rect[];
  readonly diagnostics: DiagnosticsReport;
}

const OBSTACLE_CONFIDENCE = 0.8;
const RESTRICTED_CONFIDENCE = 0.9;
const OVERLAY_CONFIDENCE = 0.9;
const STAIR_NEAR_BADGE_DIAMETERS = 3;
const UNMATCHED_STAIRS_CONFIDENCE = 0.5;

/** Deterministic ids: sort by (y, x) of the anchor and number from 1 (doc 03 §2). */
export function stableIds<T>(
  items: readonly T[],
  anchor: (t: T) => Vec2,
  prefix: string,
): string[] {
  const order = items
    .map((t, i) => ({ i, p: anchor(t) }))
    .sort((u, v) => u.p[1] - v.p[1] || u.p[0] - v.p[0] || u.i - v.i);
  const ids = new Array<string>(items.length);
  order.forEach((o, k) => {
    ids[o.i] = `${prefix}-${String(k + 1).padStart(4, "0")}`;
  });
  return ids;
}

/** Collects S11 warnings. */
class Warnings {
  readonly list: ImportWarning[] = [];
  add(code: WarningCode, message: string, at?: Vec2): void {
    this.list.push(at ? { code, message, at } : { code, message });
  }
}

/** S11 — assembles the floor draft from S0–S9 and the normalized OCR texts (doc 05 S11). */
export function assemble(
  a: Analysis,
  texts: readonly RecognizedText[],
  floorId: string,
  clock: ClockPort = { now: () => 0 },
): FloorDraft {
  const t0 = clock.now();
  const warn = new Warnings();
  const walls = assembleWalls(a, floorId);
  const wallIds = new Map(a.doors.walls.map((w, i) => [w, walls[i]?.id ?? ""]));
  const doors = assembleDoors(a, floorId, wallIds);
  const textItems = assembleTexts(a, texts, floorId);
  const obstacles = assembleObstacles(a, floorId);
  const restrictedAreas = a.overlays.restricted.map((r) => r.polygon);
  const restrictedIds = stableIds(restrictedAreas, polygonCentroid, `${floorId}-restricted`);
  const rooms = assembleRooms(a, textItems, floorId, warn);
  const pois = assemblePois(a, rooms, floorId);
  const bookableAreas = assembleBookable(a, textItems, rooms, floorId, warn);
  const connectorCandidates = assembleConnectors(a, pois, obstacles);
  const draft = {
    floorId,
    source: {
      imageHash: a.normalized.imageHash,
      widthPx: a.normalized.raster.width,
      heightPx: a.normalized.raster.height,
      ...(a.normalized.crop ? { crop: a.normalized.crop } : {}),
    },
    scaleEstimate: {
      method: a.scale.method,
      metersPerPixel: a.scale.metersPerPixel,
      confidence: a.scale.confidence,
      samples: a.scale.samples,
    },
    walls,
    doors,
    rooms: rooms.map((r) => r.spec),
    pois,
    obstacles,
    bookableAreas,
    restrictedAreas: restrictedAreas.map((polygon, i) => ({
      id: restrictedIds[i] ?? "",
      origin: "auto" as const,
      confidence: RESTRICTED_CONFIDENCE,
      polygon: poly(polygon),
    })),
    texts: textItems,
    connectorCandidates,
    nonWalls: a.ink.nonWalls,
    legendSwatches: a.overlays.legendSwatches,
  };
  const timings = { ...a.timings, "s11-assemble": clock.now() - t0 };
  return { ...draft, diagnostics: diagnostics(a, draft, timings, warn.list) };
}

function assembleWalls(a: Analysis, floorId: string): WallSpec[] {
  const ws = a.doors.walls;
  const ids = stableIds(ws, midpoint, `${floorId}-wall`);
  return ws.map((w, i) => ({
    id: ids[i] ?? "",
    origin: "auto",
    confidence: clamp01(w.confidence),
    a: pt(w.a),
    b: pt(w.b),
    thicknessPx: Math.max(1, w.thickness),
    kind: a.occupancy.exterior[i] ? "exterior" : "interior",
  }));
}

function midpoint(s: { a: Vec2; b: Vec2 }): Vec2 {
  return [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2];
}

function assembleDoors(
  a: Analysis,
  floorId: string,
  wallIds: ReadonlyMap<WallSeg, string>,
): DoorSpec[] {
  const ds = a.doors.doors;
  const ids = stableIds(ds, (d) => d.center, `${floorId}-door`);
  return ds.map((d, i) => ({
    id: ids[i] ?? "",
    origin: "auto",
    confidence: clamp01(d.confidence),
    kind: d.kind,
    center: pt(d.center),
    widthPx: d.widthPx,
    wallAngleRad: d.wallAngleRad,
    swingSide: d.swingSide,
    ...hingeOf(d),
    // Only walls the door really sits in: a jamb that is the end of a perpendicular wall (a door
    // in a corner) or a wall ending well short of the door would fail invariant 2 at save.
    hostWallIds: d.hosts
      .filter((h) =>
        doorNearWall(
          d.center,
          d.widthPx,
          h,
          BUILDING_DEFAULTS.doorHostWallToleranceThicknesses * h.thickness,
        ),
      )
      .map((h) => wallIds.get(h) ?? "")
      .filter((id) => id !== ""),
    leadsOutside: a.occupancy.leadsOutside[i] ?? false,
  }));
}

/** `hinge` relative to the wall direction: the gap end with the smaller projection is the start. */
function hingeOf(d: DoorFound): Pick<DoorSpec, "hinge" | "leafLengthPx"> {
  const out: { hinge?: "start" | "end"; leafLengthPx?: number } = {};
  if (d.leafLengthPx !== undefined && d.leafLengthPx > 0) out.leafLengthPx = d.leafLengthPx;
  if (d.kind === "single" && d.hinge) {
    const dir: Vec2 = [Math.cos(d.wallAngleRad), Math.sin(d.wallAngleRad)];
    const along = (d.hinge[0] - d.center[0]) * dir[0] + (d.hinge[1] - d.center[1]) * dir[1];
    out.hinge = along < 0 ? "start" : "end";
  }
  return out;
}

function assembleTexts(a: Analysis, texts: readonly RecognizedText[], floorId: string): TextItem[] {
  const regions = a.text.regions;
  const byId = new Map(texts.map((t) => [t.id, t]));
  const ids = stableIds(regions, (r) => [r.bbox.x, r.bbox.y], `${floorId}-text`);
  return regions.map((r, i) => {
    const t = byId.get(r.id);
    return {
      id: ids[i] ?? "",
      origin: "auto",
      confidence: clamp01(t?.confidence ?? 0),
      bbox: r.bbox,
      style: r.style,
      text: t?.text ?? "",
      rawText: t?.rawText ?? "",
      ocrConfidence: clamp01(t?.confidence ?? 0),
      ...(t?.text ? { pattern: t.pattern } : {}),
    };
  });
}

function assembleObstacles(a: Analysis, floorId: string): ObstacleSpec[] {
  const os = a.ink.obstacles;
  const ids = stableIds(os, (o) => polygonCentroid(o.polygon), `${floorId}-obstacle`);
  return os.map((o, i) => ({
    id: ids[i] ?? "",
    origin: "auto",
    confidence: OBSTACLE_CONFIDENCE,
    kind: o.kind,
    polygon: poly(o.polygon),
  }));
}

interface AssembledRoom {
  readonly spec: RoomSpec;
  /** Index of the S9 room. */
  readonly index: number;
}

function rectCenter(r: Rect): Vec2 {
  return [r.x + r.width / 2, r.y + r.height / 2];
}

function roomOfPoint(a: Analysis, p: Vec2): number | undefined {
  const { width, height } = a.normalized.raster;
  const x = Math.floor(p[0]);
  const y = Math.floor(p[1]);
  if (x < 0 || y < 0 || x >= width || y >= height) return undefined;
  const l = a.rooms.labels[y * width + x] ?? 0;
  return l > 0 ? l - 1 : undefined;
}

function assembleRooms(
  a: Analysis,
  texts: readonly TextItem[],
  floorId: string,
  warn: Warnings,
): AssembledRoom[] {
  const rs = a.rooms.rooms;
  const ids = stableIds(rs, (r) => r.pole, `${floorId}-room`);
  const textRoom = texts.map((t) => roomOfPoint(a, rectCenter(t.bbox)));
  return rs.map((r, k) => {
    const inside = texts.filter((_, i) => textRoom[i] === k);
    const label = pickLabel(inside, r.pole);
    const name = pickName(a, inside, r.overlayIndex, texts);
    if (!label) warn.add("W004", "Room without a label.", r.pole);
    const kinds = r.badgeIndices.map((i) => a.badges.badges[i]?.kind ?? "unknown");
    const words = inside.map((t) => t.text).filter((s) => s !== "");
    const type = suggestRoomType({ ...r, kinds }, name ? [name, ...words] : words);
    const spec: RoomSpec = {
      id: ids[k] ?? "",
      origin: "auto",
      confidence: clamp01(r.confidence),
      polygon: poly(r.polygon),
      type,
      bookable: r.bookable,
      restricted: r.restricted,
      ...(label ? { label, labelSource: "ocr" as const } : {}),
      ...(name ? { name } : {}),
    };
    return { spec, index: k };
  });
}

/** Room label: room-number (or prefixed) base text with the best confidence, ties nearest the pole. */
function pickLabel(inside: readonly TextItem[], pole: Vec2): string | undefined {
  const candidates = inside.filter(
    (t) => t.style === "base" && (t.pattern === "room-number" || t.pattern === "prefixed-number"),
  );
  const d = (t: TextItem): number => {
    const c = rectCenter(t.bbox);
    return Math.hypot(c[0] - pole[0], c[1] - pole[1]);
  };
  candidates.sort((u, v) => v.ocrConfidence - u.ocrConfidence || d(u) - d(v));
  return candidates[0]?.text;
}

/** Room name: the caption of its overlay, else a base word inside the room. */
function pickName(
  a: Analysis,
  inside: readonly TextItem[],
  overlayIndex: number | undefined,
  all: readonly TextItem[],
): string | undefined {
  if (overlayIndex !== undefined) {
    const caption = overlayCaption(a, overlayIndex, all);
    if (caption) return caption;
  }
  return inside.find((t) => t.style === "base" && t.pattern === "word")?.text;
}

/** Overlay caption: overlay-style texts inside the overlay, joined in reading order. */
function overlayCaption(a: Analysis, overlayIndex: number, all: readonly TextItem[]): string {
  const polygon = a.overlays.overlays[overlayIndex]?.polygon ?? [];
  return all
    .filter((t) => t.style === "overlay" && t.text && polygonContains(polygon, rectCenter(t.bbox)))
    .sort((u, v) => u.bbox.y - v.bbox.y || u.bbox.x - v.bbox.x)
    .map((t) => t.text)
    .join(" ");
}

function assemblePois(a: Analysis, rooms: readonly AssembledRoom[], floorId: string): PoiSpec[] {
  const bs = a.badges.badges;
  const ids = stableIds(bs, (b) => b.center, `${floorId}-poi`);
  return bs.map((b, i) => {
    const k = a.rooms.badgeRooms[i];
    const roomId = k === undefined ? undefined : rooms[k]?.spec.id;
    return {
      id: ids[i] ?? "",
      origin: "auto",
      confidence: clamp01(b.score),
      kind: b.kind,
      position: pt(b.center),
      ...(roomId ? { roomId } : {}),
    };
  });
}

function assembleBookable(
  a: Analysis,
  texts: readonly TextItem[],
  rooms: readonly AssembledRoom[],
  floorId: string,
  warn: Warnings,
): BookableAreaSpec[] {
  const os = a.overlays.overlays;
  const ids = stableIds(os, (o) => polygonCentroid(o.polygon), `${floorId}-bookable`);
  return os.map((o, i) => {
    const caption = overlayCaption(a, i, texts);
    const k = a.rooms.overlayRooms[i];
    const roomId = k === undefined ? undefined : rooms[k]?.spec.id;
    if (a.overlays.restricted.some((r) => polygonsOverlap(r.polygon, o.polygon))) {
      warn.add("W005", "Bookable area overlaps a restricted area.", polygonCentroid(o.polygon));
    }
    return {
      id: ids[i] ?? "",
      origin: "auto",
      confidence: OVERLAY_CONFIDENCE,
      polygon: poly(o.polygon),
      statusAtCapture: o.statusAtCapture,
      ...(caption ? { caption } : {}),
      captionTruncated: caption.endsWith("…"),
      ...(roomId ? { roomId } : {}),
    };
  });
}

/** True when a vertex of either polygon lies strictly inside the other. */
function polygonsOverlap(p: readonly Vec2[], q: readonly Vec2[]): boolean {
  return p.some((v) => polygonContains(q, v)) || q.some((v) => polygonContains(p, v));
}

function assembleConnectors(
  a: Analysis,
  pois: readonly PoiSpec[],
  obstacles: readonly ObstacleSpec[],
): ConnectorCandidate[] {
  const out: ConnectorCandidate[] = [];
  const stairs = obstacles.filter((o) => o.kind === "stair-treads");
  const matched = new Set<string>();
  a.badges.badges.forEach((b, i) => {
    const poiId = pois[i]?.id ?? "";
    if (b.kind === "elevator") {
      out.push({ kind: "elevator", position: b.center, poiId, confidence: clamp01(b.score) });
      return;
    }
    if (b.kind !== "stairs-up" && b.kind !== "stairs-down") return;
    const near = nearestObstacle(stairs, b.center, STAIR_NEAR_BADGE_DIAMETERS * 2 * b.radius);
    if (near) matched.add(near.id);
    out.push({
      kind: "stairs",
      position: b.center,
      poiId,
      ...(near ? { obstacleId: near.id } : {}),
      direction: b.kind === "stairs-up" ? "up" : "down",
      confidence: clamp01(b.score),
    });
  });
  for (const s of stairs.filter((o) => !matched.has(o.id))) {
    out.push({
      kind: "stairs",
      position: polygonCentroid(s.polygon),
      obstacleId: s.id,
      confidence: UNMATCHED_STAIRS_CONFIDENCE,
    });
  }
  return out;
}

/** Nearest obstacle whose polygon (or centroid) is within `maxPx` of the point. */
function nearestObstacle(
  obstacles: readonly ObstacleSpec[],
  p: Vec2,
  maxPx: number,
): ObstacleSpec | undefined {
  let best: ObstacleSpec | undefined;
  let bestD = maxPx;
  for (const o of obstacles) {
    const d = polygonContains(o.polygon, p) ? 0 : distanceToPolygon(o.polygon, p);
    if (d <= bestD) {
      bestD = d;
      best = o;
    }
  }
  return best;
}

function distanceToPolygon(polygon: readonly Vec2[], p: Vec2): number {
  let best = Infinity;
  for (let i = 0; i < polygon.length; i += 1) {
    const a = polygon[i] ?? p;
    const b = polygon[(i + 1) % polygon.length] ?? a;
    best = Math.min(best, segDistanceTo(p, a, b));
  }
  return best;
}

function segDistanceTo(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const t =
    len2 > 0 ? Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

type DraftBody = Omit<FloorDraft, "diagnostics">;

function diagnostics(
  a: Analysis,
  d: DraftBody,
  timingsMs: Partial<Record<StageId, number>>,
  assembleWarnings: readonly ImportWarning[],
): DiagnosticsReport {
  const groups = {
    walls: d.walls,
    doors: d.doors,
    rooms: d.rooms,
    pois: d.pois,
    obstacles: d.obstacles,
    bookableAreas: d.bookableAreas,
    restrictedAreas: d.restrictedAreas,
    texts: d.texts,
  };
  const counts: Record<string, number> = { connectorCandidates: d.connectorCandidates.length };
  const meanConfidence: Record<string, number> = {};
  for (const [k, list] of Object.entries(groups)) {
    counts[k] = list.length;
    meanConfidence[k] =
      list.length > 0 ? list.reduce((s, e) => s + e.confidence, 0) / list.length : 0;
  }
  return {
    image: { width: d.source.widthPx, height: d.source.heightPx, hash: d.source.imageHash },
    upscale: a.normalized.upscale,
    timingsMs,
    counts,
    meanConfidence,
    scale: d.scaleEstimate,
    warnings: [...analysisWarnings(a), ...assembleWarnings],
  };
}

/** Mutable copy of a point (spec shapes use mutable tuples). */
function pt(v: Vec2): [number, number] {
  return [v[0], v[1]];
}

function poly(p: readonly Vec2[]): [number, number][] {
  return p.map(pt);
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}
