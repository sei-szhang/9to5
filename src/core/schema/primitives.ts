import { z } from "zod";

/** A finite number (rejects NaN and ±Infinity from untrusted JSON). */
export const finite = z.number().refine(Number.isFinite, { error: "must be a finite number" });

/** `[x, y]` in image pixels. */
export const vec2Schema = z.tuple([finite, finite]);

/** Axis-aligned rectangle in image pixels (`RectPx`). */
export const rectSchema = z.strictObject({
  x: finite,
  y: finite,
  width: finite.refine((v) => v >= 0, { error: "must be ≥ 0" }),
  height: finite.refine((v) => v >= 0, { error: "must be ≥ 0" }),
});

/** Polygon with at least three vertices. */
export const polygonSchema = z.array(vec2Schema).min(3);

/** Value in [0, 1]. */
export const unitInterval = finite.refine((v) => v >= 0 && v <= 1, {
  error: "must be within 0..1",
});

/** ISO 8601 timestamp. */
export const isoDateTime = z.iso.datetime({ offset: true });

/** Non-empty identifier. */
export const idSchema = z.string().min(1).max(200);
