import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  boundingRect,
  closestPointOnSegment,
  distanceToSegment,
  isCounterClockwise,
  isSimplePolygon,
  orientation,
  pixelToPlan,
  planToPixel,
  polygonArea,
  polygonCentroid,
  polygonContains,
  reversePolygon,
  segmentsIntersect,
  signedArea,
} from "./index";
import { add, cross, distance, dot, length, rotate, scale, sub, type Vec2 } from "./vec2";

const SQUARE: Vec2[] = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];
const coord = fc.double({ min: -1e4, max: 1e4, noNaN: true });
const point = fc.tuple(coord, coord);

describe("vec2", () => {
  it("does basic arithmetic", () => {
    expect(add([1, 2], [3, 4])).toEqual([4, 6]);
    expect(sub([1, 2], [3, 4])).toEqual([-2, -2]);
    expect(scale([1, 2], 3)).toEqual([3, 6]);
    expect(dot([1, 2], [3, 4])).toBe(11);
    expect(cross([1, 0], [0, 1])).toBe(1);
    expect(length([3, 4])).toBe(5);
    expect(distance([0, 0], [3, 4])).toBe(5);
    expect(rotate([1, 0], Math.PI / 2)[1]).toBeCloseTo(1, 9);
  });

  it("rotation preserves length (property)", () => {
    fc.assert(
      fc.property(point, fc.double({ min: -10, max: 10, noNaN: true }), (p, angle) => {
        expect(length(rotate(p, angle))).toBeCloseTo(length(p), 6);
      }),
    );
  });
});

describe("segments", () => {
  it("measures distance to a segment, clamping at the ends", () => {
    expect(distanceToSegment([5, 3], [0, 0], [10, 0])).toBe(3);
    expect(distanceToSegment([-3, 4], [0, 0], [10, 0])).toBe(5);
    expect(closestPointOnSegment([5, 5], [2, 2], [2, 2])).toEqual([2, 2]);
  });

  it("classifies orientation", () => {
    expect(orientation([0, 0], [1, 0], [1, 1])).toBe(1);
    expect(orientation([0, 0], [1, 0], [1, -1])).toBe(-1);
    expect(orientation([0, 0], [1, 0], [2, 0])).toBe(0);
  });

  it("detects crossing, touching, collinear overlap and disjoint segments", () => {
    expect(segmentsIntersect([0, 0], [10, 10], [0, 10], [10, 0])).toBe(true);
    expect(segmentsIntersect([0, 0], [10, 0], [10, 0], [10, 5])).toBe(true);
    expect(segmentsIntersect([0, 0], [10, 0], [5, 0], [15, 0])).toBe(true);
    expect(segmentsIntersect([0, 0], [10, 0], [11, 0], [15, 0])).toBe(false);
    expect(segmentsIntersect([0, 0], [10, 0], [0, 1], [10, 1])).toBe(false);
  });
});

describe("polygons", () => {
  it("computes signed area and orientation (doc 03 example room is positive)", () => {
    expect(signedArea(SQUARE)).toBe(100);
    expect(isCounterClockwise(SQUARE)).toBe(true);
    expect(isCounterClockwise(reversePolygon(SQUARE))).toBe(false);
    const docExample: Vec2[] = [
      [36, 70],
      [264, 70],
      [264, 218],
      [36, 218],
    ];
    expect(isCounterClockwise(docExample)).toBe(true);
    expect(polygonArea(reversePolygon(SQUARE))).toBe(100);
  });

  it("detects simple and self-intersecting polygons", () => {
    expect(isSimplePolygon(SQUARE)).toBe(true);
    const bowtie: Vec2[] = [
      [0, 0],
      [10, 10],
      [10, 0],
      [0, 10],
    ];
    expect(isSimplePolygon(bowtie)).toBe(false);
    expect(
      isSimplePolygon([
        [0, 0],
        [1, 1],
      ]),
    ).toBe(false);
    const lShape: Vec2[] = [
      [0, 0],
      [10, 0],
      [10, 4],
      [4, 4],
      [4, 10],
      [0, 10],
    ];
    expect(isSimplePolygon(lShape)).toBe(true);
  });

  it("tests point containment", () => {
    expect(polygonContains(SQUARE, [5, 5])).toBe(true);
    expect(polygonContains(SQUARE, [15, 5])).toBe(false);
  });

  it("finds centroids and bounding rectangles", () => {
    expect(polygonCentroid(SQUARE)).toEqual([5, 5]);
    expect(
      polygonCentroid([
        [0, 0],
        [2, 0],
        [4, 0],
      ]),
    ).toEqual([2, 0]);
    expect(polygonCentroid([])).toEqual([0, 0]);
    expect(
      boundingRect([
        [1, 2],
        [5, -1],
      ]),
    ).toEqual({ x: 1, y: -1, width: 4, height: 3 });
    expect(boundingRect([])).toEqual({ x: 0, y: 0, width: 0, height: 0 });
  });

  it("rectangle area equals width × height for any axis-aligned box (property)", () => {
    fc.assert(
      fc.property(
        point,
        fc.double({ min: 0.1, max: 1e3, noNaN: true }),
        fc.double({ min: 0.1, max: 1e3, noNaN: true }),
        (p, w, h) => {
          const box: Vec2[] = [p, [p[0] + w, p[1]], [p[0] + w, p[1] + h], [p[0], p[1] + h]];
          // Shoelace cancels large coordinates, so compare with a relative tolerance.
          expect(Math.abs(polygonArea(box) - w * h) / (w * h)).toBeLessThan(
            1e-6 * (1 + Math.abs(p[0]) + Math.abs(p[1])),
          );
          expect(polygonContains(box, [p[0] + w / 2, p[1] + h / 2])).toBe(true);
        },
      ),
    );
  });
});

describe("similarity transforms (doc 03 §1)", () => {
  const t = { metersPerPixel: 0.0381, rotationRad: 0.3, translateM: [2, -1] as Vec2 };

  it("round-trips pixel → plan → pixel (property)", () => {
    fc.assert(
      fc.property(point, (p) => {
        const back = planToPixel(t, pixelToPlan(t, p));
        expect(back[0]).toBeCloseTo(p[0], 6);
        expect(back[1]).toBeCloseTo(p[1], 6);
      }),
    );
  });
});
