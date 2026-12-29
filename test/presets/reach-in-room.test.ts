/** Everything in a shipped world can be used from its own room (SCR-2490, SCR-2491). */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SPOT_USE_M, sessionScene } from "../../src/game/workweek-scene";
import { Navigator, inRoom } from "../../src/world";
import { loadPackage, type World } from "../../src/workweek";
import type { Vec2 } from "../../src/core";

function load(dir: string, file: string, scenarioId: string | undefined): World {
  const { world } = loadPackage((n) => JSON.parse(readFileSync(dir + n, "utf8")) as unknown, file, {
    asset: (p) => new Uint8Array(readFileSync(dir + p)),
    now: "2000-01-01T00:00:00.000Z",
    appVersion: "test",
    ...(scenarioId ? { scenarioId } : {}),
  });
  if (!world) throw new Error(`${dir} does not load`);
  return world;
}

function scenarioIds(dir: string): (string | undefined)[] {
  const path = `${dir}cfg/scenarios.json`;
  if (!existsSync(path)) return [undefined];
  const file = JSON.parse(readFileSync(path, "utf8")) as { scenarios: { id: string }[] };
  return file.scenarios.map((s) => s.id);
}

const worlds = ["story", "challenge", "tutorial"].flatMap((kind) =>
  readdirSync(`content/${kind}`, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => `content/${kind}/${d.name}/`),
);

/** Whether someone can stand in `roomId` within reach of `at`. */
function reachable(world: World, floorId: string, roomId: string, at: Vec2): boolean {
  const model = world.office.models.get(floorId);
  const nav = new Navigator(model);
  for (let x = -SPOT_USE_M; x <= SPOT_USE_M; x += 0.2)
    for (let y = -SPOT_USE_M; y <= SPOT_USE_M; y += 0.2) {
      const p: Vec2 = [at[0] + x, at[1] + y];
      if (Math.hypot(x, y) <= SPOT_USE_M && nav.canStand(p) && inRoom(model, p, roomId))
        return true;
    }
  return false;
}

/** The things of one scenario that nobody can stand in the room of. */
function outOfReach(world: World): string[] {
  const scene = sessionScene(world, 1, new Map());
  if (!scene) return [];
  const things = [...scene.spots, ...scene.pickups, ...scene.readables, ...scene.collectibles];
  return things.filter((t) => !reachable(world, t.floorId, t.roomId, t.position)).map((t) => t.id);
}

describe("reach within a room", () => {
  for (const dir of worlds) {
    const file = readdirSync(dir).find((f) => f.endsWith(".world"));
    if (!file) continue;
    it(`${dir} leaves nothing out of reach`, () => {
      for (const id of scenarioIds(dir)) expect(outOfReach(load(dir, file, id))).toEqual([]);
    });
  }
});
