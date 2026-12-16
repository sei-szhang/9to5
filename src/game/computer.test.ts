import { describe, expect, it } from "vitest";
import { Rng } from "../core";
import { loadPreset } from "../../test/helpers/presets";
import { buildFloorModel, chooseSpawn, FloorModelCache, Navigator } from "../world";
import { placeStation } from "./computer";

describe("computer station (issue #40)", () => {
  it("stands on reachable floor beside the start point and adds a desk POI", () => {
    const spec = loadPreset("preset-floor-1", "derived");
    const cache = new FloorModelCache(spec);
    const spawn = chooseSpawn(spec, (id) => cache.get(id), new Rng(1));
    const { spec: play, station } = placeStation(spec, spawn, cache.get(spawn.floorId));
    const d = Math.hypot(
      station.position[0] - spawn.position[0],
      station.position[1] - spawn.position[1],
    );
    expect(d).toBeGreaterThan(1);
    expect(d).toBeLessThan(1.6);
    const floor = play.floors.find((f) => f.id === station.floorId);
    expect(floor?.pois.some((p) => p.id.endsWith("-poi-station") && p.kind === "workstation")).toBe(
      true,
    );
    // The original building is untouched (the station is never saved).
    expect(spec.floors.some((f) => f.pois.some((p) => p.id.endsWith("-poi-station")))).toBe(false);
    const model = buildFloorModel(play, station.floorId);
    expect(new Navigator(model).canStand(spawn.position)).toBe(true);
    // Drawn as the distinct computer prop, not an ordinary desk (issue #2 feedback).
    expect(model.geometry.props.filter((p) => p.kind === "computer")).toHaveLength(1);
  });
});
