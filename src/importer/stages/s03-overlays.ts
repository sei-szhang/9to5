import type { ImporterConfig, Rect, Vec2 } from "../../core";
import { componentMask, fillHoles, labelComponents, type Component } from "../lib/components";
import { simplifyRing, traceOuterContour } from "../lib/contour";
import { distanceTransform } from "../lib/distance";
import { maskWhere } from "../lib/mask";
import { close, erode } from "../lib/morphology";
import { thin } from "../lib/skeleton";
import {
  ColorClass,
  type Mask,
  type OverlayRegion,
  type RestrictedRegion,
  type StageContext,
} from "../types";
import type { ClassMap } from "./s01-classify";

/** Output of S3. */
export interface OverlayOutput {
  readonly overlays: OverlayRegion[];
  readonly restricted: RestrictedRegion[];
  /** Small closed crimson squares next to text: legend keys, not restricted areas. */
  readonly legendSwatches: Rect[];
}

/** S3 — bookable overlays and restricted outlines (doc 05 S3). */
export function detectOverlays(
  classes: ClassMap,
  badgeMask: Mask,
  config: ImporterConfig,
  ctx: StageContext,
): OverlayOutput {
  const overlays = [
    ...overlaysOf(classes, badgeMask, ColorClass.GREEN, "green", config),
    ...overlaysOf(classes, badgeMask, ColorClass.RASPBERRY, "raspberry", config),
  ];
  const { restricted, legendSwatches } = restrictedAreas(classes, badgeMask, config);
  ctx.progress(1);
  return { overlays, restricted, legendSwatches };
}

function overlaysOf(
  classes: ClassMap,
  badgeMask: Mask,
  cls: number,
  color: "green" | "raspberry",
  config: ImporterConfig,
): OverlayRegion[] {
  const raw = maskWhere(
    classes.width,
    classes.height,
    classes.data,
    (v, i) => v === cls && !badgeMask.data[i],
  );
  const closed = close(raw, config.overlayCloseRadiusPx);
  const out: OverlayRegion[] = [];
  for (const c of labelComponents(closed).components) {
    if (c.area < config.overlayMinAreaPx) continue;
    const polygon = componentPolygon(c, classes.width, config.rdpEpsilonPx);
    if (polygon.length < 3) continue;
    out.push({
      polygon,
      color,
      statusAtCapture: color === "green" ? "available" : "booked",
      areaPx: c.area,
    });
  }
  return out;
}

/** Outer contour of a component in image coordinates, simplified. */
export function componentPolygon(c: Component, imageWidth: number, epsilon: number): Vec2[] {
  const m = componentMask(c, imageWidth, 1);
  return offsetRing(simplifyRing(traceOuterContour(m), epsilon), m.x0, m.y0);
}

function offsetRing(ring: readonly Vec2[], dx: number, dy: number): Vec2[] {
  return ring.map((p) => [p[0] + dx, p[1] + dy]);
}

function restrictedAreas(
  classes: ClassMap,
  badgeMask: Mask,
  config: ImporterConfig,
): { restricted: RestrictedRegion[]; legendSwatches: Rect[] } {
  const crimson = maskWhere(
    classes.width,
    classes.height,
    classes.data,
    (v) => v === ColorClass.CRIMSON,
  );
  const restricted: RestrictedRegion[] = [];
  const legendSwatches: Rect[] = [];
  for (const c of labelComponents(crimson).components) {
    const stroke = strokeWidth(c, classes.width);
    if (stroke < config.restrictedMinStrokePx) continue;
    const region = enclosedRegion(c, classes, badgeMask);
    if (region.interior === 0) continue;
    if (region.raspberryShare > 0.5) continue;
    if (isLegendSwatch(c.bbox, classes, config)) {
      legendSwatches.push(c.bbox);
      continue;
    }
    const inset = erode(region.filled, stroke / 2);
    const ring = traceOuterContour(inset);
    if (ring.length < 3) continue;
    const polygon = offsetRing(
      simplifyRing(ring, config.rdpEpsilonPx),
      region.filled.x0,
      region.filled.y0,
    );
    restricted.push({ polygon, strokePx: stroke });
  }
  return { restricted, legendSwatches };
}

/** Stroke width of a component: 2 × the median distance-transform value on its skeleton. */
export function strokeWidth(c: Component, imageWidth: number): number {
  const m = componentMask(c, imageWidth, 1);
  const dt = distanceTransform(m);
  const skeleton = thin(m);
  const values: number[] = [];
  for (let i = 0; i < skeleton.data.length; i += 1) if (skeleton.data[i]) values.push(dt[i] ?? 0);
  if (values.length === 0) return 0;
  values.sort((a, b) => a - b);
  return 2 * (values[Math.floor(values.length / 2)] ?? 0);
}

/**
 * The crimson ring with its interior filled. Badges drawn over the border would break the ring, so
 * masked badge pixels inside the ring's bounding box count as border.
 */
function enclosedRegion(
  c: Component,
  classes: ClassMap,
  badgeMask: Mask,
): { filled: Mask & { x0: number; y0: number }; interior: number; raspberryShare: number } {
  const m = componentMask(c, classes.width, 1);
  const ring = Uint8Array.from(m.data);
  for (let y = 1; y < m.height - 1; y += 1) {
    for (let x = 1; x < m.width - 1; x += 1) {
      if (badgeMask.data[(y + m.y0) * classes.width + x + m.x0]) ring[y * m.width + x] = 1;
    }
  }
  const filled = fillHoles({ ...m, data: ring });
  let interior = 0;
  let raspberry = 0;
  for (let i = 0; i < filled.data.length; i += 1) {
    if (!filled.data[i] || ring[i]) continue;
    interior += 1;
    const x = (i % m.width) + m.x0;
    const y = Math.floor(i / m.width) + m.y0;
    if (classes.data[y * classes.width + x] === ColorClass.RASPBERRY) raspberry += 1;
  }
  return { filled, interior, raspberryShare: interior === 0 ? 0 : raspberry / interior };
}

/**
 * Legend key test (S3 step 5): a closed crimson square no larger than `legendMaxSidePx` with
 * text-sized ink starting within twice its side to the right, on the same line.
 */
function isLegendSwatch(bbox: Rect, classes: ClassMap, config: ImporterConfig): boolean {
  const side = Math.max(bbox.width, bbox.height);
  if (side > config.legendMaxSidePx) return false;
  const x0 = bbox.x + bbox.width;
  const x1 = Math.min(classes.width, x0 + 2 * side);
  for (let y = bbox.y; y < bbox.y + bbox.height && y < classes.height; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      if (classes.data[y * classes.width + x] === ColorClass.INK) return true;
    }
  }
  return false;
}
