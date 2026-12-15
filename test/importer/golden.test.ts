import { beforeAll, describe, expect, it } from "vitest";
import { polygonContains, type OcrResult, type Vec2 } from "../../src/core";
import {
  DEFAULT_PROFILE,
  analyze,
  assemble,
  normalizeTexts,
  type Analysis,
  type FloorDraft,
} from "../../src/importer";
import { loadFixtureRaster, loadTruth, type FixtureTruth } from "../helpers/importer";

/**
 * Golden tests (doc 05 §11): S0–S9 and S11 on the fixture PNG and WebP renders, with OCR stubbed by
 * the truth text, compared with `fixtures/truth` using the tolerances of `fixtures/README.md`.
 */

type Ext = "png" | "webp";
type Bbox = [number, number, number, number];

interface Run {
  readonly truth: FixtureTruth;
  readonly analysis: Analysis;
  readonly draft: FloorDraft;
}

const FLOORS = ["floor1", "floor2"] as const;
const runs = new Map<string, Run>();

async function runFixture(name: string, ext: Ext): Promise<Run> {
  const raster = await loadFixtureRaster(name, ext);
  const truth = loadTruth(name);
  const result = analyze({ raster, imageHash: `${name}.${ext}`, profile: DEFAULT_PROFILE });
  if (!result.ok) throw new Error(result.error.message);
  const analysis = result.value;
  const texts = normalizeTexts(analysis.text.regions, stubOcr(analysis, truth), DEFAULT_PROFILE);
  return { truth, analysis, draft: assemble(analysis, texts, name === "floor1" ? "f1" : "f2") };
}

function inBbox(p: Vec2, b: Bbox, pad = 0): boolean {
  return p[0] >= b[0] - pad && p[0] <= b[2] + pad && p[1] >= b[1] - pad && p[1] <= b[3] + pad;
}

/** OCR stub: the truth label for base text over a room's `labelAt`, the caption for overlay text. */
function stubOcr(a: Analysis, truth: FixtureTruth): OcrResult[] {
  const used = new Set<string>();
  return a.text.crops.map((crop) => {
    const region = a.text.regions.find((r) => r.id === crop.id);
    if (!region) return { id: crop.id, text: "", confidence: 0 };
    const box: Bbox = [
      region.bbox.x,
      region.bbox.y,
      region.bbox.x + region.bbox.width,
      region.bbox.y + region.bbox.height,
    ];
    const center: Vec2 = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
    if (region.style === "base") {
      const room = truth.rooms.find((r) => inBbox(r.labelAt, box, 2));
      return { id: crop.id, text: room?.label ?? "", confidence: room ? 0.9 : 0 };
    }
    const area = truth.bookableAreas.find(
      (b) => b.caption !== undefined && inBbox(center, b.bbox) && !used.has(b.caption),
    );
    if (area?.caption) used.add(area.caption);
    return { id: crop.id, text: area?.caption ?? "", confidence: area ? 0.9 : 0 };
  });
}

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function segDist(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

function samples(a: Vec2, b: Vec2): Vec2[] {
  const n = Math.max(1, Math.ceil(dist(a, b)));
  return Array.from({ length: n + 1 }, (_, i) => [
    a[0] + ((b[0] - a[0]) * i) / n,
    a[1] + ((b[1] - a[1]) * i) / n,
  ]);
}

function polygonIouWithBbox(polygon: readonly Vec2[], b: Bbox): number {
  const xs = polygon.map((p) => p[0]);
  const ys = polygon.map((p) => p[1]);
  const x0 = Math.floor(Math.min(b[0], ...xs));
  const y0 = Math.floor(Math.min(b[1], ...ys));
  const x1 = Math.ceil(Math.max(b[2], ...xs));
  const y1 = Math.ceil(Math.max(b[3], ...ys));
  let inter = 0;
  let union = 0;
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const p: Vec2 = [x + 0.5, y + 0.5];
      const inP = polygonContains(polygon, p);
      const inB = inBbox(p, b);
      if (inP && inB) inter += 1;
      if (inP || inB) union += 1;
    }
  }
  return union > 0 ? inter / union : 0;
}

function polygonBbox(polygon: readonly Vec2[]): Bbox {
  const xs = polygon.map((p) => p[0]);
  const ys = polygon.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function bboxIou(a: Bbox, b: Bbox): number {
  const iw = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));
  const ih = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const inter = iw * ih;
  const area = (r: Bbox): number => (r[2] - r[0]) * (r[3] - r[1]);
  return inter / (area(a) + area(b) - inter);
}

/** Door matches for one floor: [truth matched count, truth count, detected matched, detected]. */
function doorMatches(run: Run): { tp: number; truth: number; good: number; found: number } {
  const { draft, truth } = run;
  const ds = draft.doors.filter((d) => d.kind !== "opening");
  let tp = 0;
  const matched = new Set<string>();
  for (const t of truth.doors) {
    const d = ds.find(
      (x) =>
        !matched.has(x.id) &&
        dist(x.center, t.center) <= 6 &&
        Math.abs(x.widthPx - t.width) <= 0.2 * t.width &&
        x.kind === t.kind &&
        swingMatches(x.wallAngleRad, x.swingSide, t.swingDirection),
    );
    if (d) {
      tp += 1;
      matched.add(d.id);
    }
  }
  return { tp, truth: truth.doors.length, good: matched.size, found: ds.length };
}

function swingMatches(angle: number, side: number, dir: [number, number]): boolean {
  const n: Vec2 = [-Math.sin(angle) * side, Math.cos(angle) * side];
  return n[0] * dir[0] + n[1] * dir[1] > 0.5;
}

describe.each(["png", "webp"] as const)("golden %s", (ext) => {
  beforeAll(async () => {
    for (const f of FLOORS) runs.set(`${f}.${ext}`, await runFixture(f, ext));
  }, 60_000);
  const get = (f: string): Run => {
    const r = runs.get(`${f}.${ext}`);
    if (!r) throw new Error("missing run");
    return r;
  };

  it.each(FLOORS)("%s: badges", (f) => {
    const { draft, truth } = get(f);
    let hits = 0;
    for (const t of truth.badges) {
      const kind = t.glyph.startsWith("bathroom") ? "restroom" : t.glyph;
      if (draft.pois.some((p) => dist(p.position, t.center) <= 3 && p.kind === kind)) hits += 1;
    }
    expect(hits / truth.badges.length).toBeGreaterThanOrEqual(0.95);
    expect(draft.pois.length).toBe(truth.badges.length);
  });

  it("doors: recall and precision pooled over both floors (D-049)", () => {
    const m = FLOORS.map((f) => doorMatches(get(f)));
    const tp = m.reduce((s, x) => s + x.tp, 0);
    const n = m.reduce((s, x) => s + x.truth, 0);
    const good = m.reduce((s, x) => s + x.good, 0);
    const found = m.reduce((s, x) => s + x.found, 0);
    expect(tp / n).toBeGreaterThanOrEqual(0.9);
    expect(good / found).toBeGreaterThanOrEqual(0.9);
  });

  it.each(FLOORS)("%s: openings", (f) => {
    const { draft, truth } = get(f);
    for (const o of truth.openings) {
      expect(draft.doors.some((d) => d.kind === "opening" && dist(d.center, o.center) <= 6)).toBe(
        true,
      );
    }
  });

  it.each(FLOORS)("%s: walls", (f) => {
    const { draft, truth } = get(f);
    const tw = truth.walls.filter((w) => w.kind !== "detail");
    let total = 0;
    let near = 0;
    for (const w of tw) {
      for (const p of samples(w.a, w.b)) {
        total += 1;
        if (draft.walls.some((x) => segDist(p, x.a, x.b) <= 3)) near += 1;
      }
    }
    expect(near / total).toBeGreaterThanOrEqual(0.9);
    let len = 0;
    let far = 0;
    for (const x of draft.walls) {
      for (const p of samples(x.a, x.b)) {
        len += 1;
        const onWall = tw.some((w) => segDist(p, w.a, w.b) <= 3);
        const onObstacle = truth.obstacles.some((o) => inBbox(p, o.bbox, 3));
        if (!onWall && !onObstacle) far += 1;
      }
    }
    expect(far / len).toBeLessThanOrEqual(0.05);
    for (const nw of truth.nonWalls.filter((x) => x.kind === "dashed-divider")) {
      const mid: Vec2 = [(nw.from[0] + nw.to[0]) / 2, (nw.from[1] + nw.to[1]) / 2];
      expect(draft.walls.some((x) => segDist(mid, x.a, x.b) <= 3)).toBe(false);
    }
  });

  it.each(FLOORS)("%s: restricted areas and legend swatch", (f) => {
    const { draft, truth } = get(f);
    expect(draft.restrictedAreas.length).toBe(truth.restricted.length);
    for (const t of truth.restricted) {
      const best = Math.max(
        ...draft.restrictedAreas.map((r) => polygonIouWithBbox(r.polygon, t.bbox)),
      );
      expect(best).toBeGreaterThanOrEqual(0.9);
    }
    expect(draft.legendSwatches.length).toBe(truth.legendSwatches.length);
  });

  it.each(FLOORS)("%s: bookable areas", (f) => {
    const { draft, truth } = get(f);
    expect(draft.bookableAreas.length).toBe(truth.bookableAreas.length);
    for (const t of truth.bookableAreas) {
      // Truth gives a bbox (room 202 is L-shaped), so compare bounding boxes (D-050).
      const match = draft.bookableAreas.find(
        (b) => bboxIou(polygonBbox(b.polygon), t.bbox) >= 0.85,
      );
      expect(match, `overlay ${JSON.stringify(t.bbox)}`).toBeDefined();
      expect(match?.statusAtCapture).toBe(t.overlay === "green" ? "available" : "booked");
      expect(match?.caption).toBe(t.caption);
    }
  });

  it.each(FLOORS)("%s: rooms", (f) => {
    const { draft, truth } = get(f);
    for (const t of truth.rooms) {
      const hits = draft.rooms.filter((r) => polygonContains(r.polygon, t.labelAt));
      expect(hits, `room ${t.label}`).toHaveLength(1);
      const room = hits[0];
      expect(room?.label).toBe(t.label);
      expect(room?.restricted).toBe(t.restricted);
      expect(room?.bookable).toBe(t.bookable);
    }
  });

  it.each(FLOORS)("%s: scale within 5 %%", (f) => {
    const { draft, truth } = get(f);
    const pxPerFoot = 0.3048 / draft.scaleEstimate.metersPerPixel;
    expect(Math.abs(pxPerFoot / truth.scale.pixelsPerFoot - 1)).toBeLessThanOrEqual(0.05);
  });

  it.each(FLOORS)("%s: connector candidates", (f) => {
    const { draft, truth } = get(f);
    for (const t of truth.connectors) {
      expect(
        draft.connectorCandidates.some(
          (c) => c.kind === t.kind && dist(c.position, t.badgeAt) <= 3,
        ),
      ).toBe(true);
    }
    const stairs = draft.connectorCandidates.find((c) => c.kind === "stairs" && c.poiId);
    expect(stairs?.obstacleId).toBeDefined();
  });
});
