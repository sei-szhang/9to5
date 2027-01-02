/** Where the story worlds hide their collectibles (SCR-2593). */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Vec2 } from "../../src/core";
import { collectibleSpot, collectiblesOf, loadPackage } from "../../src/workweek";
import { FloorModelCache, roomAt, type FloorModel } from "../../src/world";
import { Navigator } from "../../src/world";

const worlds = readdirSync("content/story").filter((n) =>
  statSync(`content/story/${n}`).isDirectory(),
);

/** Meters from `p` to the nearest wall of the floor. */
function toWall(model: FloorModel, p: Vec2): number {
  return Math.min(
    ...model.geometry.walls.map(({ a, b }) => {
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1);
      const k = Math.max(0, Math.min(1, t));
      return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy);
    }),
  );
}

describe("collectibles of the story worlds", () => {
  it.each(worlds)("%s hides most by a wall, and all within reach", (name) => {
    const dir = `content/story/${name}/`;
    const { world } = loadPackage(
      (n) => JSON.parse(readFileSync(dir + n, "utf8")) as unknown,
      `${name}.world`,
      {
        asset: (p) => new Uint8Array(readFileSync(dir + p)),
        now: "2000-01-01T00:00:00.000Z",
        appVersion: "test",
      },
    );
    const models = new FloorModelCache(world!.office.spec);
    const items = collectiblesOf(world!.files.collectibles);
    let near = 0;
    for (const item of items) {
      const model = models.get(item.floorId);
      const at = collectibleSpot(world!.office.spec, model, item);
      expect(at, item.id).toBeDefined();
      expect(roomAt(model, at!)?.id, item.id).toBe(item.spaceId);
      const room = model.rooms.find((r) => r.id === item.spaceId)!;
      const nav = new Navigator(model);
      const from = nav.nearestStandable(room.interiorPoint ?? at!, 5)!;
      const stand = nav.nearestStandable(at!, 1.2)!;
      expect(nav.find(from, stand).ok, item.id).toBe(true);
      if (toWall(model, at!) <= 0.75) near += 1;
    }
    expect(near / items.length).toBeGreaterThanOrEqual(0.7);
    expect(near).toBeLessThan(items.length);
  });
});
