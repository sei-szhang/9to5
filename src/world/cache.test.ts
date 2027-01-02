import { describe, expect, it } from "vitest";
import { clone, makeBuilding } from "../../test/helpers/building";
import { FloorModelCache, buildFloorModel } from "./index";

describe("floors shared between caches", () => {
  it("builds an equal floor once, and the same as a fresh build", () => {
    const first = new FloorModelCache(clone(makeBuilding())).get("f1");
    expect(new FloorModelCache(clone(makeBuilding())).get("f1")).toBe(first);
    expect(first).toEqual(buildFloorModel(makeBuilding(), "f1"));
  });

  it("builds a floor again when anything it is made from differs", () => {
    const first = new FloorModelCache(makeBuilding()).get("f1");
    const moved = clone(makeBuilding());
    moved.floors[0]!.doors[0]!.center[0] += 10;
    expect(new FloorModelCache(moved).get("f1")).not.toBe(first);
    const larger = new FloorModelCache({ ...makeBuilding(), worldScale: 1.5 }).get("f1");
    expect(larger.grid.width).toBeGreaterThan(first.grid.width);
  });

  it("drops the floors used longest ago", () => {
    const first = new FloorModelCache(makeBuilding()).get("f1");
    for (let i = 0; i < 20; i += 1) {
      const other = clone(makeBuilding());
      other.floors[0]!.name = `Floor ${String(i)}`;
      new FloorModelCache(other).get("f1");
    }
    expect(new FloorModelCache(makeBuilding()).get("f1")).not.toBe(first);
  });
});
