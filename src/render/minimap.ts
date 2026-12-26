import type { Vec2 } from "../core";
import { roomAt, isStationPoi, type FloorModel } from "../world";

/** Fits a floor's plan bounds into a square canvas. */
export interface MinimapTransform {
  readonly scale: number;
  readonly offset: Vec2;
  readonly min: Vec2;
}

const ROOM_FILL: Record<string, string> = {
  conference: "#9fb8a9",
  office: "#a3acb8",
  "open-work": "#a3acb8",
  hoteling: "#a3acb8",
  kitchen: "#c9b99c",
  break: "#c9b99c",
  restroom: "#b6c2c8",
};

/** Plan → minimap pixels for a canvas of `size` px with `pad` px margin. */
export function minimapTransform(model: FloorModel, size: number, pad = 8): MinimapTransform {
  const xs = model.rooms.flatMap((r) => r.polygon.map((p) => p[0]));
  const zs = model.rooms.flatMap((r) => r.polygon.map((p) => p[1]));
  const min: Vec2 = [Math.min(...xs), Math.min(...zs)];
  const max: Vec2 = [Math.max(...xs), Math.max(...zs)];
  const scale = (size - 2 * pad) / Math.max(max[0] - min[0], max[1] - min[1], 1);
  const offset: Vec2 = [
    (size - (max[0] - min[0]) * scale) / 2,
    (size - (max[1] - min[1]) * scale) / 2,
  ];
  return { scale, offset, min };
}

/** Plan point → canvas pixel. */
export function toMinimap(t: MinimapTransform, p: Vec2): Vec2 {
  return [t.offset[0] + (p[0] - t.min[0]) * t.scale, t.offset[1] + (p[1] - t.min[1]) * t.scale];
}

/** Canvas pixel → plan point (for click-to-move on the minimap, doc 07 §7). */
export function fromMinimap(t: MinimapTransform, px: Vec2): Vec2 {
  return [t.min[0] + (px[0] - t.offset[0]) / t.scale, t.min[1] + (px[1] - t.offset[1]) / t.scale];
}

/** Draws rooms, walls, the computer station and connectors. Redrawn only when the floor changes. */
export function drawMinimapBase(
  ctx: CanvasRenderingContext2D,
  model: FloorModel,
  t: MinimapTransform,
  /** The full map's colors: one for discovered rooms, one for the rest, which show no icons. */
  rooms?: {
    readonly known: (roomId: string) => boolean;
    readonly fill: { readonly known: string; readonly unknown: string };
  },
): void {
  const { width, height } = ctx.canvas;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "rgba(20, 23, 27, 0.85)";
  ctx.fillRect(0, 0, width, height);
  for (const room of model.rooms) {
    ctx.beginPath();
    room.polygon.forEach((p, i) => {
      const q = toMinimap(t, p);
      if (i === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.closePath();
    ctx.fillStyle = rooms
      ? rooms.fill[rooms.known(room.id) ? "known" : "unknown"]
      : (ROOM_FILL[room.type] ?? "#bdb9b0");
    ctx.fill();
  }
  ctx.strokeStyle = "#f2f1ed";
  ctx.lineWidth = 1.5;
  for (const w of model.geometry.walls) {
    const a = toMinimap(t, w.a);
    const b = toMinimap(t, w.b);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  // Of the blueprint's points of interest only the player's computer is drawn: nothing else
  // among them is in the 3D office or can be used.
  for (const poi of model.pois) {
    if (!isStationPoi(poi.id)) continue;
    // The player's computer: a bright square with a monitor glyph (issue #40).
    const q = toMinimap(t, poi.position);
    ctx.fillStyle = "#e07a00";
    ctx.fillRect(q[0] - 5, q[1] - 5, 10, 10);
    ctx.fillStyle = "#4fc3f7";
    ctx.fillRect(q[0] - 3, q[1] - 3, 6, 4);
  }
  for (const c of model.connectors) {
    const inside = rooms && roomAt(model, c.position);
    if (inside && !rooms.known(inside.id)) continue;
    const q = toMinimap(t, c.position);
    ctx.fillStyle = "#2f80ed";
    ctx.fillRect(q[0] - 4, q[1] - 4, 8, 8);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 8px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(c.kind === "elevator" ? "E" : "S", q[0], q[1] + 0.5);
  }
}

/** Draws the player arrow and the camera's view cone over the base layer. */
export function drawMinimapPlayer(
  ctx: CanvasRenderingContext2D,
  t: MinimapTransform,
  player: Vec2,
  facing: number,
  viewDir: Vec2,
): void {
  const p = toMinimap(t, player);
  const cone = Math.atan2(viewDir[1], viewDir[0]);
  ctx.fillStyle = "rgba(47, 128, 237, 0.18)";
  ctx.beginPath();
  ctx.moveTo(p[0], p[1]);
  ctx.arc(p[0], p[1], 40, cone - 0.5, cone + 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.translate(p[0], p[1]);
  ctx.rotate(facing);
  ctx.fillStyle = "#2f80ed";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, 5);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-5, -5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
