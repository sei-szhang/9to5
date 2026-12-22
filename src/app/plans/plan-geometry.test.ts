import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateBlueprintText } from "../../plan";
import {
  boxOf,
  floorPoints,
  floorStats,
  placeIndex,
  planPoint,
  spaceAt,
  zoomBox,
} from "./plan-geometry";

const plan = validateBlueprintText(
  readFileSync("docs/blueprint-spec/schema-example.json", "utf8"),
).plan!;

describe("plan viewer geometry", () => {
  it("indexes elements by id and floor/id, including stair stops and starts", () => {
    const places = placeIndex(plan);
    expect(places.get("f1-door-107")?.floorId).toBe("f1-floor");
    expect(places.get("f2-floor/f1-connector-stairs")?.points).toEqual([[22, 4.2]]);
    expect(places.get("starts[0]")?.floorId).toBe("f1-floor");
  });

  it("frames points with padding", () => {
    expect(boxOf(floorPoints(plan.floors[0]!), 1)).toEqual({ x: -1, y: -1, w: 26, h: 14 });
    expect(boxOf([], 1)).toEqual({ x: 0, y: 0, w: 10, h: 10 });
  });

  it("zooms about a point, within the width limits", () => {
    const box = { x: 0, y: 0, w: 20, h: 10 };
    expect(zoomBox(box, [5, 5], 0.5, 1, 100)).toEqual({ x: 2.5, y: 2.5, w: 10, h: 5 });
    expect(zoomBox(box, [0, 0], 100, 1, 40).w).toBe(40);
    expect(zoomBox(box, [0, 0], 0.001, 4, 40).w).toBe(4);
  });

  it("maps a screen point into the letterboxed plan", () => {
    // 10 px per meter, with 50 px of bar above and below.
    const screen = { left: 100, top: 0, width: 200, height: 200 };
    expect(planPoint({ x: 0, y: 0, w: 20, h: 10 }, screen, [100, 50])).toEqual([0, 0]);
    expect(planPoint({ x: 0, y: 0, w: 20, h: 10 }, screen, [300, 150])).toEqual([20, 10]);
  });

  it("finds the space under a point and counts a floor", () => {
    const floor = plan.floors[0]!;
    for (const s of floor.spaces) {
      const [x, y] = [0, 1].map((i) => s.polygon.reduce((a, p) => a + p[i]!, 0) / s.polygon.length);
      expect(spaceAt(floor, [x!, y!])).toBeDefined();
    }
    expect(spaceAt(floor, [-100, -100])).toBeUndefined();
    expect(floorStats(plan, floor)).toMatch(/^\d+ rooms? · .* · \d+ doors? · /);
  });
});
