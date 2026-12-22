import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import type { BuildingSpec } from "../core";
import { buildFloorModel, FloorModelCache, withBuildingPois } from "../world";
import { presetPath } from "../../tools/make-presets.mjs";
import { loadPackage } from "../workweek";
import { prepareSession } from "./session";
import { placeStation } from "./computer";

const preset = (id: string): BuildingSpec =>
  JSON.parse(readFileSync(presetPath(id), "utf8")) as BuildingSpec;

const DIR = "content/test/full-scenario-test/";
function demo(lazyFloors: boolean) {
  return loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "full-scenario-test.scnr",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
      lazyFloors,
    },
  );
}

// eslint-disable-next-line @typescript-eslint/unbound-method -- restored after each test
const realGet = FloorModelCache.prototype.get;
afterEach(() => {
  FloorModelCache.prototype.get = realGet;
});

/** Counts floor model builds (cache misses) while `fn` runs. */
async function builds(fn: () => Promise<unknown>): Promise<string[]> {
  const built: string[] = [];
  FloorModelCache.prototype.get = function (this: FloorModelCache, id: string) {
    if (!this.has(id)) built.push(id);
    return realGet.call(this, id);
  };
  await fn();
  return built;
}

describe("floor loading (SCR-040, SCR-770)", () => {
  it("the cache reports and accepts models without building", () => {
    const spec = preset("preset-demo-office");
    const cache = new FloorModelCache(spec, 1);
    const f1 = spec.floors[0]?.id ?? "";
    const f2 = spec.floors[1]?.id ?? "";
    expect(cache.has(f1)).toBe(false);
    cache.put(buildFloorModel(spec, f1));
    expect(cache.has(f1)).toBe(true);
    cache.put(buildFloorModel(spec, f2));
    // Capacity 1: the older floor is dropped.
    expect(cache.has(f1)).toBe(false);
    expect(cache.building).toBe(spec);
  });

  it("prepares a multi-floor building by building every floor once", async () => {
    const spec = preset("preset-loop-office");
    let floor = "";
    const built = await builds(async () => {
      const p = await prepareSession(spec, { seed: 3, start: "random" }, () => undefined);
      floor = p.spawn.floorId;
      expect(p.models.size).toBe(spec.floors.length);
      expect(p.loadMs).toBeGreaterThan(0);
    });
    expect(built[0]).toBe(floor);
    expect([...built].sort()).toEqual(spec.floors.map((f) => f.id).sort());
  }, 30000);

  it("adding the station to a built floor matches a full rebuild", () => {
    const spec = preset("preset-floor-1");
    const floorId = spec.floors[0]?.id ?? "";
    const model = buildFloorModel(spec, floorId);
    const spawn = {
      floorId,
      position: model.rooms[0]?.interiorPoint ?? [0, 0],
      facing: 0,
      source: "room" as const,
      startDeskIndex: undefined,
    };
    const placed = placeStation(spec, spawn, model);
    const patched = withBuildingPois(model, placed.spec);
    const rebuilt = buildFloorModel(placed.spec, floorId);
    expect(patched.pois).toEqual(rebuilt.pois);
    expect(JSON.stringify(patched.geometry)).toBe(JSON.stringify(rebuilt.geometry));
  }, 30000);

  it("a lazy scenario load checks the start floor, keeps its model and finds the same problems", () => {
    const lazy = demo(true);
    const full = demo(false);
    expect(lazy.problems).toEqual(full.problems);
    const world = lazy.scenario?.world;
    const start = world?.starts[0]?.floorId ?? "";
    expect(world?.models.has(start)).toBe(true);
    // The second floor is checked when the player first goes there.
    expect(world?.deferred).toEqual(["f2-floor"]);
    expect(world?.checkFloor(start)).toEqual([]);
    expect(world?.checkFloor("f2-floor")).toEqual([]);
    // Coworkers on a floor built later keep their own position as the spot to walk to.
    const here = world?.coworkers.filter((c) => c.placement.floorId === start) ?? [];
    expect(here.every((c) => c.approach !== undefined)).toBe(true);
  }, 30000);
});
