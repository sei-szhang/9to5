import type { Vec2 } from "../../core";
import type { BuildingDraft, EditorFloor } from "./draft";

/** Format tag of the sanitized export (issue #2 feedback: share a plan's geometry safely). */
export const SANITIZED_FORMAT = "9to5-sanitized-geometry";

const r1 = (v: number): number => Math.round(v * 10) / 10;
const pt = (p: Vec2): [number, number] => [r1(p[0]), r1(p[1])];
const poly = (ps: readonly Vec2[]): [number, number][] => ps.map(pt);
const conf = (e: { readonly origin: string; readonly confidence: number }) => ({
  origin: e.origin,
  confidence: Math.round(e.confidence * 100) / 100,
});

function sanitizeFloor(f: EditorFloor, index: number): Record<string, unknown> {
  const wallIndex = new Map(f.walls.map((w, i) => [w.id, i]));
  return {
    floor: index + 1,
    imageSizePx: [f.source.widthPx, f.source.heightPx],
    metersPerPixel: f.scaleEstimate.metersPerPixel,
    scaleMethod: f.scaleEstimate.method,
    scaleConfidence: f.scaleEstimate.confidence,
    scaleSamples: f.scaleEstimate.samples,
    walls: f.walls.map((w) => ({
      a: pt(w.a),
      b: pt(w.b),
      thicknessPx: r1(w.thicknessPx),
      kind: w.kind,
      ...conf(w),
    })),
    doors: f.doors.map((d) => ({
      kind: d.kind,
      center: pt(d.center),
      widthPx: r1(d.widthPx),
      wallAngleRad: Math.round(d.wallAngleRad * 1000) / 1000,
      swingSide: d.swingSide,
      ...(d.leafLengthPx === undefined ? {} : { leafLengthPx: r1(d.leafLengthPx) }),
      hostWalls: d.hostWallIds.map((id) => wallIndex.get(id) ?? -1),
      leadsOutside: d.leadsOutside,
      ...conf(d),
    })),
    // Room outlines only: no number, name, type, restricted or bookable flag.
    rooms: f.rooms.map((r) => ({
      polygon: poly(r.polygon),
      hadLabel: Boolean(r.label),
      ...conf(r),
    })),
    obstacles: f.obstacles.map((o) => ({ kind: o.kind, polygon: poly(o.polygon), ...conf(o) })),
    icons: f.pois.map((p) => ({ kind: p.kind, position: pt(p.position) })),
    stairsAndElevators: f.connectorCandidates.map((c) => ({
      kind: c.kind,
      position: pt(c.position),
    })),
    // Where text was found (it is removed from the drawing before walls), without the text.
    textBoxes: f.texts.map((t) => t.bbox),
  };
}

/**
 * A geometry-only copy of the draft for sharing to diagnose extraction (issue #2 feedback): wall,
 * door, room-outline, obstacle, icon and text-box geometry in image pixels, with the importer's
 * confidence. It leaves out every name, label, room number and type, restricted and bookable
 * flag, OCR text, file name, image hash, id, date and the building name; floors are numbered.
 */
export function sanitizedExport(draft: BuildingDraft, appVersion: string): string {
  const data = {
    format: SANITIZED_FORMAT,
    version: 1,
    appVersion,
    doorWidthM: draft.doorWidthM,
    floors: draft.floors.map(sanitizeFloor),
  };
  return JSON.stringify(data, null, 1);
}
