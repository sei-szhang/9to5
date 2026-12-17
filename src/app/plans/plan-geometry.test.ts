import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateFloorPlanText } from "../../plan";
import { floorPoints, placeIndex, viewBoxOf } from "./plan-geometry";

const plan = validateFloorPlanText(
  readFileSync("docs/floorplan-spec/example-two-floor.json", "utf8"),
).plan!;

describe("plan viewer geometry", () => {
  it("indexes elements by id and floor/id, including stair stops and starts", () => {
    const places = placeIndex(plan);
    expect(places.get("d102")?.floorId).toBe("f1");
    expect(places.get("f2/stair-a")?.points).toEqual([[17, 8]]);
    expect(places.get("starts[0]")?.floorId).toBe("f1");
  });

  it("frames points with padding", () => {
    expect(viewBoxOf(floorPoints(plan.floors[0]!), 1)).toBe("-1 -1 22 12");
    expect(viewBoxOf([], 1)).toBe("0 0 10 10");
  });
});
