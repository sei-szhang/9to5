import { describe, expect, it, vi } from "vitest";
import { mapInfo, mapPoiAt } from "../../src/game/map-info";
import { itemMarks } from "../../src/workweek";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

vi.setConfig({ testTimeout: 60_000 });

/** Wall and floor pictures (SCR-550): the popup ones are walked up to, read and mapped. */
describe("pictures", () => {
  const start = () => new Playtest(demoScenario(), { seed: 7 });

  it("offers a spot for each picture with a popup, and only those", () => {
    const g = start();
    expect(g.scene.readables.map((r) => r.id).sort()).toEqual([
      "board-conference",
      "poster-office",
    ]);
  });

  it("is walked up to in its own room, read once and kept on the map", () => {
    const g = start();
    const poster = g.scene.readables.find((r) => r.id === "poster-office")!;
    expect(g.run.pictureSeen(poster.id)).toBe(false);
    expect(itemMarks(g.run).get(poster.id)).toBe("!");
    expect(g.walkTo(poster.floorId, poster.approach)).toBe(true);
    g.step(1);

    expect(g.run.viewPicture(poster.id)).toMatchObject({
      title: "Quiet hours",
      imageId: "quiet-poster",
    });
    expect(g.run.pictureSeen(poster.id)).toBe(true);
    expect(itemMarks(g.run).has(poster.id)).toBe(false);
    const sources = g.mapSources(poster.floorId);
    const poi = mapPoiAt(sources, poster.position, 0.3)!;
    expect(poi.id).toBe(poster.id);
    expect(mapInfo(sources, poi)!.title).toBe("Quiet hours");
  });

  it("builds the floor's pictures with a data URL each", () => {
    const g = start();
    const model = g.scene.models!.get("f1-floor");
    const drawn = g.scene.decor.pictures!(model);
    expect(drawn).toHaveLength(6);
    expect(drawn.every((p) => p.url.startsWith("data:image/svg+xml"))).toBe(true);
    expect(drawn.filter((p) => p.readable)).toHaveLength(2);
  });
});
