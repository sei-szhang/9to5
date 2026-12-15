import type { Vec2 } from "../core";
import { createMask, drawLine, fillDisk, fillPolygon } from "./lib/mask";
import type { FloorDraft } from "./stages/s11-assemble";
import type { Mask, RasterRGBA } from "./types";

/** An RGB color with alpha 0..1. */
type Paint = readonly [number, number, number, number];

const FADE = 0.4;
const COLORS = {
  wall: [220, 30, 30, 1],
  gap: [20, 170, 60, 1],
  leaf: [255, 140, 0, 1],
  badge: [30, 90, 230, 1],
  unknownBadge: [220, 0, 220, 1],
  text: [0, 200, 220, 1],
  restricted: [200, 0, 40, 0.8],
  bookableGreen: [20, 170, 60, 1],
  bookableRaspberry: [200, 0, 90, 1],
  obstacle: [110, 110, 110, 0.8],
  nonWall: [130, 130, 130, 1],
  warning: [240, 200, 0, 1],
} as const satisfies Record<string, Paint>;
const ROOM_ALPHA = 0.25;
const HATCH_SPACING_PX = 6;
const DASH_PX = 4;
const WARNING_SIZE_PX = 9;

/**
 * Diagnostics overlay of doc 05 (FR-IMP-15): the source faded to 40 % with every extracted element
 * drawn over it. Text (badge kinds, OCR text, room labels, warning codes) is drawn by the UI on top,
 * from the draft, so this stays a pure raster function.
 */
export function renderDiagnostics(source: RasterRGBA, draft: FloorDraft): RasterRGBA {
  const out = fade(source);
  const paint = (m: Mask, c: Paint): void => {
    blend(out, m, c);
  };
  const { width: w, height: h } = source;
  draft.rooms.forEach((r, i) => {
    paint(polygonFill(w, h, r.polygon), [...hue(i), ROOM_ALPHA]);
  });
  for (const r of draft.restrictedAreas) paint(hatch(w, h, r.polygon), COLORS.restricted);
  for (const o of draft.obstacles) paint(hatch(w, h, o.polygon), COLORS.obstacle);
  for (const b of draft.bookableAreas) {
    const color =
      b.statusAtCapture === "available" ? COLORS.bookableGreen : COLORS.bookableRaspberry;
    paint(outline(w, h, b.polygon, 2), color);
  }
  for (const n of draft.nonWalls) paint(dashed(w, h, n.a, n.b, 1), COLORS.nonWall);
  paint(walls(w, h, draft, "interior"), COLORS.wall);
  paint(walls(w, h, draft, "exterior"), COLORS.wall);
  for (const d of draft.doors) drawDoor(w, h, d, paint);
  for (const p of draft.pois) {
    paint(ring(w, h, p.position, 14), p.kind === "unknown" ? COLORS.unknownBadge : COLORS.badge);
  }
  for (const t of draft.texts) {
    const { x, y, width, height } = t.bbox;
    const box: Vec2[] = [
      [x, y],
      [x + width, y],
      [x + width, y + height],
      [x, y + height],
    ];
    paint(outline(w, h, box, 1), COLORS.text);
  }
  for (const warning of draft.diagnostics.warnings) {
    if (warning.at) paint(triangle(w, h, warning.at), COLORS.warning);
  }
  return out;
}

function fade(src: RasterRGBA): RasterRGBA {
  const data = new Uint8ClampedArray(src.data.length);
  for (let i = 0; i < data.length; i += 4) {
    for (let k = 0; k < 3; k += 1) data[i + k] = 255 - FADE * (255 - (src.data[i + k] ?? 255));
    data[i + 3] = 255;
  }
  return { width: src.width, height: src.height, data };
}

function blend(out: RasterRGBA, m: Mask, [r, g, b, a]: Paint): void {
  for (let i = 0; i < m.data.length; i += 1) {
    if (!m.data[i]) continue;
    const j = i * 4;
    out.data[j] = (out.data[j] ?? 0) * (1 - a) + r * a;
    out.data[j + 1] = (out.data[j + 1] ?? 0) * (1 - a) + g * a;
    out.data[j + 2] = (out.data[j + 2] ?? 0) * (1 - a) + b * a;
  }
}

/** Distinct hues by golden-angle stepping. */
function hue(i: number): [number, number, number] {
  const h = (i * 137.508) % 360;
  const f = (n: number): number => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * (1 - 0.6 * Math.max(0, Math.min(k, 4 - k, 1))));
  };
  return [f(5), f(3), f(1)];
}

function polygonFill(w: number, h: number, polygon: readonly Vec2[]): Mask {
  const m = createMask(w, h);
  fillPolygon(m, polygon);
  return m;
}

function outline(w: number, h: number, polygon: readonly Vec2[], width: number): Mask {
  const m = createMask(w, h);
  polygon.forEach((a, i) => {
    drawLine(m, a, polygon[(i + 1) % polygon.length] ?? a, width);
  });
  return m;
}

/** Diagonal hatch inside the polygon plus its outline. */
function hatch(w: number, h: number, polygon: readonly Vec2[]): Mask {
  const m = polygonFill(w, h, polygon);
  for (let i = 0; i < m.data.length; i += 1) {
    const x = i % w;
    const y = (i - x) / w;
    if ((x + y) % HATCH_SPACING_PX !== 0) m.data[i] = 0;
  }
  const edge = outline(w, h, polygon, 1);
  for (let i = 0; i < m.data.length; i += 1) if (edge.data[i]) m.data[i] = 1;
  return m;
}

function dashed(w: number, h: number, a: Vec2, b: Vec2, width: number): Mask {
  const m = createMask(w, h);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let s = 0; s < len; s += 2 * DASH_PX) {
    const t0 = s / len;
    const t1 = Math.min(1, (s + DASH_PX) / len);
    drawLine(m, lerp(a, b, t0), lerp(a, b, t1), width);
  }
  return m;
}

function lerp(a: Vec2, b: Vec2, t: number): Vec2 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function walls(w: number, h: number, d: FloorDraft, kind: "interior" | "exterior"): Mask {
  const m = createMask(w, h);
  for (const x of d.walls)
    if (x.kind === kind) drawLine(m, x.a, x.b, kind === "exterior" ? 3 : 1.5);
  return m;
}

function drawDoor(
  w: number,
  h: number,
  d: FloorDraft["doors"][number],
  paint: (m: Mask, c: Paint) => void,
): void {
  const dir: Vec2 = [Math.cos(d.wallAngleRad), Math.sin(d.wallAngleRad)];
  const half = d.widthPx / 2;
  const a: Vec2 = [d.center[0] - dir[0] * half, d.center[1] - dir[1] * half];
  const b: Vec2 = [d.center[0] + dir[0] * half, d.center[1] + dir[1] * half];
  if (d.kind === "opening") {
    paint(dashed(w, h, a, b, 2), COLORS.gap);
    return;
  }
  const gap = createMask(w, h);
  drawLine(gap, a, b, 2);
  paint(gap, COLORS.gap);
  const normal: Vec2 = [-dir[1] * d.swingSide, dir[0] * d.swingSide];
  const leaf = createMask(w, h);
  const hinge = d.hinge === "end" ? b : a;
  const len = d.leafLengthPx ?? d.widthPx;
  drawLine(leaf, hinge, [hinge[0] + normal[0] * len, hinge[1] + normal[1] * len], 1.5);
  // Swing arrow: a short stroke from the center toward the swing side.
  drawLine(leaf, d.center, [d.center[0] + normal[0] * 6, d.center[1] + normal[1] * 6], 1);
  paint(leaf, COLORS.leaf);
}

function ring(w: number, h: number, c: Vec2, r: number): Mask {
  const m = createMask(w, h);
  fillDisk(m, c[0], c[1], r);
  fillDisk(m, c[0], c[1], r - 2, 0);
  return m;
}

function triangle(w: number, h: number, at: Vec2): Mask {
  const s = WARNING_SIZE_PX;
  return polygonFill(w, h, [
    [at[0], at[1] - s],
    [at[0] + s, at[1] + s * 0.7],
    [at[0] - s, at[1] + s * 0.7],
  ]);
}
