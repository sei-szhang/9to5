import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateBlueprintText } from "../../plan";
import { floorPoints, placeIndex, viewBoxOf } from "./plan-geometry";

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
    expect(viewBoxOf(floorPoints(plan.floors[0]!), 1)).toBe("-1 -1 26 14");
    expect(viewBoxOf([], 1)).toBe("0 0 10 10");
  });
});
