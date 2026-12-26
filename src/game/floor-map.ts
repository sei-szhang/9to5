import type { BuildingSpec, Vec2 } from "../core";
import { toMinimap, type MinimapTransform } from "../render";
import { connectorUse, type FloorOption } from "../sim";
import { roomAt, type FloorModel, type RoomInfo } from "../world";

/**
 * Pure helpers of the full-floor map (issue #23, SCR-022): fitting a floor into a rectangle,
 * room labels, room search and the next stairs or elevator leg toward another floor.
 */

/** Fits a floor's room bounds into a `width` × `height` px rectangle with `pad` px margin. */
export function fitPlan(
  model: FloorModel,
  width: number,
  height: number,
  pad = 24,
): MinimapTransform {
  const { min, max } = planBounds(model);
  const spanX = Math.max(max[0] - min[0], 1);
  const spanZ = Math.max(max[1] - min[1], 1);
  const scale = Math.max(Math.min((width - 2 * pad) / spanX, (height - 2 * pad) / spanZ), 0.01);
  const offset: Vec2 = [(width - spanX * scale) / 2, (height - spanZ * scale) / 2];
  return { scale, offset, min };
}

/** How the full map is looked at: `zoom` times the whole-floor fit, centered on a plan point. */
export interface PlanView {
  readonly zoom: number;
  readonly center: Vec2;
}

/** The closest the map zooms, as a multiple of the whole-floor fit. */
export const MAP_MAX_ZOOM = 6;
/** The most a map opens zoomed, so the rooms around the player still show (SCR-1590). */
const MAP_OPEN_ZOOM = 2.2;
/** A floor that nearly fills the frame anyway opens whole. */
const MAP_ZOOM_FROM = 1.5;

/** The zoom at which the floor fills the longer side of the frame, within limits. */
export function openZoom(model: FloorModel, width: number, height: number, pad = 24): number {
  const { min, max } = planBounds(model);
  const x = (width - 2 * pad) / Math.max(max[0] - min[0], 1);
  const z = (height - 2 * pad) / Math.max(max[1] - min[1], 1);
  const fill = Math.max(x, z) / Math.max(Math.min(x, z), 0.01);
  return fill < MAP_ZOOM_FROM ? 1 : Math.min(fill, MAP_OPEN_ZOOM);
}

/**
 * The transform of a view, and the view as it was allowed: zoom in range, and no further to a side
 * than the floor reaches. Zoom 1 is the whole floor, as {@link fitPlan} draws it.
 */
export function viewPlan(
  model: FloorModel,
  width: number,
  height: number,
  view: PlanView,
  pad = 24,
): { readonly t: MinimapTransform; readonly view: PlanView } {
  const fit = fitPlan(model, width, height, pad);
  const { min, max } = planBounds(model);
  const zoom = clampTo(view.zoom, 1, MAP_MAX_ZOOM);
  const scale = fit.scale * zoom;
  const axis = (i: 0 | 1, size: number): number => {
    const room = (size / 2 - pad) / scale;
    const low = min[i] + room;
    const high = max[i] - room;
    return low >= high ? (min[i] + max[i]) / 2 : clampTo(view.center[i], low, high);
  };
  const center: Vec2 = [axis(0, width), axis(1, height)];
  const offset: Vec2 = [
    width / 2 - (center[0] - min[0]) * scale,
    height / 2 - (center[1] - min[1]) * scale,
  ];
  return { t: { scale, offset, min }, view: { zoom, center } };
}

/** The view after zooming by `factor` around a canvas pixel and dragging by `drag` pixels. */
export function moveView(
  t: MinimapTransform,
  width: number,
  height: number,
  view: PlanView,
  at: Vec2,
  factor: number,
  drag: Vec2,
): PlanView {
  const zoom = clampTo(view.zoom * factor, 1, MAP_MAX_ZOOM);
  const k = zoom / view.zoom;
  // The plan point under `at` stays under the finger.
  const scale = t.scale * k;
  const under = (i: 0 | 1): number => t.min[i] + (at[i] - t.offset[i]) / t.scale;
  const center = (i: 0 | 1, size: number): number =>
    under(i) + (size / 2 - at[i] - drag[i]) / scale;
  return { zoom, center: [center(0, width), center(1, height)] };
}

function clampTo(v: number, low: number, high: number): number {
  return Math.min(Math.max(v, low), high);
}

function planBounds(model: FloorModel): { readonly min: Vec2; readonly max: Vec2 } {
  const xs = model.rooms.flatMap((r) => r.polygon.map((p) => p[0]));
  const zs = model.rooms.flatMap((r) => r.polygon.map((p) => p[1]));
  return { min: [Math.min(...xs), Math.min(...zs)], max: [Math.max(...xs), Math.max(...zs)] };
}

/** Where a room's label goes on the map and what it says. */
export interface MapLabel {
  readonly roomId: string;
  /** Plan point the label is centered on. */
  readonly at: Vec2;
  /** The room's label (bold line). */
  readonly label: string | undefined;
  readonly name: string | undefined;
  /** Room width in plan meters, to decide whether the name fits. */
  readonly widthM: number;
}

/** Labels for every room that has a label or a name, at its interior point (or centroid). */
export function mapLabels(model: FloorModel): MapLabel[] {
  return model.rooms
    .filter((r) => r.label !== undefined || r.name !== undefined)
    .map((r) => {
      const xs = r.polygon.map((p) => p[0]);
      const at: Vec2 = r.interiorPoint ?? centroid(r.polygon);
      return {
        roomId: r.id,
        at,
        label: r.label,
        name: r.name,
        widthM: Math.max(...xs) - Math.min(...xs),
      };
    });
}

function centroid(polygon: readonly Vec2[]): Vec2 {
  const n = Math.max(polygon.length, 1);
  const sum = polygon.reduce<Vec2>((s, p) => [s[0] + p[0], s[1] + p[1]], [0, 0]);
  return [sum[0] / n, sum[1] / n];
}

/** One room found by the map's search box. */
export interface RoomHit {
  readonly floorId: string;
  readonly floorName: string;
  readonly room: RoomInfo;
}

/**
 * Rooms on any floor whose label, name or type contains every word of `query` (case ignored).
 * Exact label matches come first, then by floor level and label. At most `limit` hits.
 */
export function searchRooms(
  spec: BuildingSpec,
  model: (floorId: string) => FloorModel,
  query: string,
  limit = 12,
  /** Rooms that may be found (the discovered ones, SCR-1770). */
  include: (floorId: string, roomId: string) => boolean = () => true,
): RoomHit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const q = words.join(" ");
  const floors = [...spec.floors].sort((a, b) => a.level - b.level);
  const hits = floors.flatMap((f) =>
    model(f.id)
      .rooms.filter((r) => {
        const text = [r.label, r.name, r.type].filter(Boolean).join(" ").toLowerCase();
        return include(f.id, r.id) && words.every((w) => text.includes(w));
      })
      .map((room) => ({ floorId: f.id, floorName: f.name, room })),
  );
  const exact = (h: RoomHit) => (h.room.label?.toLowerCase() === q ? 0 : 1);
  return hits
    .map((h, i) => ({ h, i }))
    .sort((a, b) => exact(a.h) - exact(b.h) || a.i - b.i)
    .map((x) => x.h)
    .slice(0, limit);
}

/** The next connector to take toward another floor, and which floor to pick there. */
export interface RouteLeg {
  readonly connectorId: string;
  readonly position: Vec2;
  readonly floorId: string;
}

/**
 * Picks the connector on `model`'s floor that gets closest to `targetFloorId`: one that reaches it
 * directly wins, then the one whose best stop is fewest levels away, then the nearest to `from`.
 * Undefined when no connector here leads anywhere nearer.
 */
export function nextLeg(
  spec: BuildingSpec,
  model: FloorModel,
  from: Vec2,
  targetFloorId: string,
  /** False for a floor the player may not enter now (SCR-201). */
  canEnter: (floorId: string) => boolean = () => true,
): RouteLeg | undefined {
  const target = spec.floors.find((f) => f.id === targetFloorId);
  if (!target || targetFloorId === model.floorId) return undefined;
  const away = (o: FloorOption) => Math.abs(o.level - target.level);
  let best: { leg: RouteLeg; levels: number; dist: number } | undefined;
  for (const zone of model.connectors) {
    const connector = spec.connectors.find((c) => c.id === zone.connectorId);
    if (!connector) continue;
    const use = connectorUse(spec, connector, model.floorId);
    const options = use.t === "go" ? [use.option] : use.t === "choose" ? use.options : [];
    const open = options.filter((o) => canEnter(o.floorId));
    const option = open.sort((a, b) => away(a) - away(b))[0];
    if (!option || away(option) >= Math.abs(model.level - target.level)) continue;
    const levels = away(option);
    const dist = Math.hypot(zone.position[0] - from[0], zone.position[1] - from[1]);
    if (!best || levels < best.levels || (levels === best.levels && dist < best.dist)) {
      best = {
        leg: { connectorId: zone.connectorId, position: zone.position, floorId: option.floorId },
        levels,
        dist,
      };
    }
  }
  return best?.leg;
}

/** Colors of the map overlay drawn on top of the minimap base layer. */
const LABEL_INK = "#1c1f24";
const LABEL_HALO = "rgba(255, 255, 255, 0.85)";
const HIGHLIGHT = "#f2c94c";

/** Draws room labels and connector names over a base drawn by `drawMinimapBase`. */
export function drawMapLabels(
  ctx: CanvasRenderingContext2D,
  model: FloorModel,
  t: MinimapTransform,
  /** Rooms whose names and stairs are shown (SCR-1770). */
  named: (roomId: string) => boolean = () => true,
): void {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  const size = Math.round(Math.min(Math.max(t.scale * 0.55, 10), 15));
  for (const l of mapLabels(model).filter((x) => named(x.roomId))) {
    const q = toMinimap(t, l.at);
    const roomPx = l.widthM * t.scale - 4;
    ctx.font = `700 ${String(size - 2)}px sans-serif`;
    // The description is left out of a room too narrow for it.
    const fits = (name: string) => l.label === undefined || ctx.measureText(name).width <= roomPx;
    const lines: [string, string][] = [];
    if (l.label !== undefined) lines.push([l.label, `700 ${String(size)}px sans-serif`]);
    if (l.name !== undefined && fits(l.name)) {
      lines.push([l.name, `700 ${String(size - 2)}px sans-serif`]);
    }
    lines.forEach(([text, font], i) => {
      const y = q[1] + (i - (lines.length - 1) / 2) * size;
      haloText(ctx, text, font, q[0], y);
    });
  }
  // Name a stairs or elevator only where its room does not already say it.
  for (const c of model.connectors) {
    const room = roomAt(model, c.position);
    if (room?.label !== undefined || room?.name !== undefined) continue;
    if (room && !named(room.id)) continue;
    const q = toMinimap(t, c.position);
    ctx.textAlign = "left";
    haloText(ctx, c.name, `700 ${String(size - 2)}px sans-serif`, q[0] + 8, q[1]);
    ctx.textAlign = "center";
  }
}

function haloText(ctx: CanvasRenderingContext2D, text: string, font: string, x: number, y: number) {
  ctx.font = font;
  ctx.lineWidth = 3;
  ctx.strokeStyle = LABEL_HALO;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = LABEL_INK;
  ctx.fillText(text, x, y);
}

/** The full map's two room colors (SCR-1770). */
export const MAP_FILL = { known: "#ece8da", unknown: "#7d828c" } as const;

/**
 * The shape of a floor the player has not been on (SCR-1041): all its rooms in one color, so no
 * wall, room or symbol inside it shows.
 */
export function drawFloorSilhouette(
  ctx: CanvasRenderingContext2D,
  model: FloorModel,
  t: MinimapTransform,
): void {
  ctx.fillStyle = SILHOUETTE;
  // A stroke of the same color closes the gaps walls leave between rooms.
  ctx.strokeStyle = SILHOUETTE;
  ctx.lineWidth = Math.max(t.scale * 0.3, 2);
  ctx.lineJoin = "miter";
  for (const room of model.rooms) {
    ctx.beginPath();
    room.polygon.forEach((p, i) => {
      const q = toMinimap(t, p);
      if (i === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  const { width, height } = ctx.canvas;
  const dpr = ctx.getTransform().a || 1;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  haloText(ctx, "Undiscovered", "700 16px sans-serif", width / dpr / 2, height / dpr / 2);
}

const SILHOUETTE = "#6b6f78";

/** Outlines rooms (hover, search matches) on the map. */
export function drawRoomOutlines(
  ctx: CanvasRenderingContext2D,
  rooms: readonly RoomInfo[],
  t: MinimapTransform,
): void {
  ctx.strokeStyle = HIGHLIGHT;
  ctx.lineWidth = 3;
  ctx.fillStyle = "rgba(242, 201, 76, 0.25)";
  for (const room of rooms) {
    ctx.beginPath();
    room.polygon.forEach((p, i) => {
      const q = toMinimap(t, p);
      if (i === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
