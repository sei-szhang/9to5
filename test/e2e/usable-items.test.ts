import { describe, expect, it, vi } from "vitest";
import { mapInfo, mapPoiAt } from "../../src/game/map-info";
import { useMarkHeight, USE_MARK_HEIGHT_M } from "../../src/render/use-marks";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

vi.setConfig({ testTimeout: 60_000 });

/** Items a fetch task searches: their map symbol, popup and overhead mark. */
describe("usable items", () => {
  const start = () => new Playtest(demoScenario(), { seed: 7 });

  it("shows an item on the map once its room is explored, with its own popup", () => {
    const g = start();
    const shelf = g.scene.markers.find((m) => m.kind === "item")!;
    const onMap = () => g.mapSources(shelf.floorId).markers.some((m) => m.id === shelf.id);
    expect(onMap()).toBe(false);

    const spot = g.scene.pickups.find((p) => p.id === shelf.id)!;
    expect(g.walkTo(spot.floorId, spot.approach)).toBe(true);
    g.step(1);

    expect(onMap()).toBe(true);
    const sources = g.mapSources(shelf.floorId);
    const poi = mapPoiAt(sources, shelf.position, 0.3)!;
    expect(poi).toEqual({ kind: "item", id: shelf.id, floorId: shelf.floorId });
    const info = mapInfo(sources, poi)!;
    expect(info.title).toBe(shelf.label);
    expect(info.commands.map((c) => c.label)).toEqual(["Go here"]);
  });

  it("puts the mark above the item and under the ceiling", () => {
    const half = USE_MARK_HEIGHT_M / 2;
    expect(useMarkHeight(0.75, 3) - half).toBeGreaterThan(0.75);
    expect(useMarkHeight(2.9, 3) + half).toBeLessThanOrEqual(3);
  });
});
