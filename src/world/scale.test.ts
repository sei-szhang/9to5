import { describe, expect, it } from "vitest";
import { Rng, type BuildingSpec, type WallSpec } from "../core";
import { loadPreset } from "../../test/helpers/presets";
import { makeFloor } from "../../test/helpers/building";
import {
  buildFloorModel,
  chooseSpawn,
  mainRegion,
  resolveWorldScale,
  solidifyClosedRooms,
} from ".";

describe("world scale (SCR-021, issue #21)", () => {
  it.each(["preset-floor-1", "preset-demo-office", "preset-loop-office"])(
    "%s: one derived k for the whole building, within the clamp",
    (id) => {
      const s = resolveWorldScale(loadPreset(id, "derived"));
      expect(s.source).not.toBe("override");
      expect(s.k).toBeGreaterThanOrEqual(1);
      expect(s.k).toBeLessThanOrEqual(1.6);
    },
  );

  it("BuildingSpec.worldScale overrides and is clamped", () => {
    expect(resolveWorldScale(loadPreset("preset-floor-1", 1.25)).k).toBe(1.25);
    expect(resolveWorldScale(loadPreset("preset-floor-1", 9)).k).toBe(1.6);
  });

  it("scales lengths by k: a door 3 m apart in plan is 3k m apart in game", () => {
    const b = loadPreset("preset-floor-1", 1.5);
    const one = buildFloorModel(loadPreset("preset-floor-1", 1), "f1");
    const big = buildFloorModel(b, "f1");
    expect(big.grid.width * big.grid.cellM).toBeCloseTo(one.grid.width * one.grid.cellM * 1.5, 0);
  });
});

describe("closed rooms are solid (issue #35)", () => {
  it("keeps rooms that have a door", () => {
    const f = makeFloor("f1", 1, 0);
    expect(solidifyClosedRooms(f)).toBe(f);
  });

  it("turns a room with no door into an obstacle", () => {
    const f = { ...makeFloor("f1", 1, 0), doors: [] };
    const out = solidifyClosedRooms(f);
    expect(out.rooms).toHaveLength(0);
    expect(out.obstacles.filter((o) => o.kind === "other")).toHaveLength(2);
  });
});

describe("spawn avoids isolated pockets (issue #35)", () => {
  it("ignores a spawn marker inside a walled-off box", () => {
    const base = loadPreset("preset-floor-1");
    const marker = base.markers.spawn;
    const f1 = base.floors[0];
    if (!marker || !f1) throw new Error("preset has no spawn marker");
    const [x, y] = marker.position;
    const r = 30;
    const box: [number, number][] = [
      [x - r, y - r],
      [x + r, y - r],
      [x + r, y + r],
      [x - r, y + r],
    ];
    const walls: WallSpec[] = box.map((a, i) => ({
      id: `f1-wall-u000${i + 1}`,
      origin: "manual",
      confidence: 1,
      a,
      b: box[(i + 1) % 4] ?? a,
      thicknessPx: 4,
      kind: "interior",
    }));
    const spec: BuildingSpec = {
      ...base,
      floors: [{ ...f1, walls: [...f1.walls, ...walls] }, ...base.floors.slice(1)],
    };
    const s = chooseSpawn(spec, (id) => buildFloorModel(spec, id), new Rng(3));
    expect(s.source).not.toBe("spawn-marker");
    const model = buildFloorModel(spec, s.floorId);
    const c = model.grid.cellOf(s.position);
    expect(mainRegion(model).has(model.grid.index(c.x, c.y))).toBe(true);
  });
});
