import { describe, expect, it, vi } from "vitest";
import { mapInfo, mapPoiAt } from "../../src/game/map-info";
import { useLabelSpot, USE_LABEL_RADIUS_M, type Usable } from "../../src/render/connector-labels";
import { SPOT_USE_M } from "../../src/game/workweek-scene";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

vi.setConfig({ testTimeout: 60_000 });

/** Items a fetch task searches: their map symbol, popup and "USE" floor label. */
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

  it("puts the floor label clear of the item, within reach of it", () => {
    const item: Usable = {
      id: "shelf",
      floorId: "f",
      roomId: "r",
      position: [0, 0],
      approach: [0, 1],
      footprint: [1.2, 0.5],
    };
    const [x, z] = useLabelSpot(item);
    expect(x).toBe(0);
    expect(z).toBeGreaterThanOrEqual(0.25 + USE_LABEL_RADIUS_M - 0.01);
    expect(z).toBeLessThan(SPOT_USE_M);
  });
});
