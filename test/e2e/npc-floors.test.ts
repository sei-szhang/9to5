import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Vec2 } from "../../src/core";
import { loadPackage, type World } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";

const DIR = "content/test/test-npc-floors/";

function world(): World {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "test-npc-floors.world",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  expect(load.problems).toEqual([]);
  if (!load.world) throw new Error("no world");
  return load.world;
}

/** Walking colleagues who change floors (SCR-450), in "Test: NPC floor changes". */
describe("NPC walking between floors", () => {
  const s = world();
  const dist = (a: Vec2, b: Vec2): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

  /** Where a ride on `kind` lets off and is taken from, on a floor. */
  const door = (g: Playtest, floorId: string, kind: "stairs" | "elevator"): Vec2 => {
    const zone = g.models.get(floorId).connectors.find((z) => z.kind === kind);
    if (!zone) throw new Error(`No ${kind} on ${floorId}`);
    return zone.arrival;
  };

  /** Steps until `id` is on `floorId`; returns where they stood just before. */
  function ride(g: Playtest, id: string, floorId: string): Vec2 {
    let last = g.colleague(id).position;
    for (let i = 0; i < 30 * 300; i += 1) {
      if (g.colleague(id).floorId === floorId) return last;
      g.step();
      if (g.colleague(id).floorId === floorId) return last;
      last = g.colleague(id).position;
    }
    throw new Error(`${id} never reached ${floorId}`);
  }

  /** Steps until `id` has stopped in `roomId` (a walker also stops while giving way). */
  function arrive(g: Playtest, id: string, roomId: string): void {
    const there = (): boolean => g.colleague(id).roomId === roomId && !g.colleague(id).moving;
    for (let i = 0; i < 30 * 120 && !there(); i += 1) g.step();
    expect(there()).toBe(true);
  }

  it.each([
    ["omar-takes-stairs", "stairs", "f2-hoteling", "f1-office-west"],
    ["nia-takes-elevator", "elevator", "f2-it", "f1-lobby"],
  ] as const)("%s goes up and comes back by the %s", (id, kind, upstairs, back) => {
    const g = new Playtest(s);
    const up = door(g, "f1-floor", kind);
    expect(dist(ride(g, id, "f2-floor"), up)).toBeLessThan(0.5);
    expect(g.colleague(id).roomId).toBe(upstairs);
    // The player, still downstairs, can no longer reach them.
    expect(g.canTalkTo(id)).toBe(false);

    // Upstairs they are found where they went, and can be talked to.
    expect(g.walkToRoom("f2-floor", upstairs)).toBe(true);
    expect(g.colleague(id).roomId).toBe(upstairs);
    expect(g.walkToColleague(id)).toBe(true);
    expect(g.talkTo(id)).toBeDefined();

    // With both floors loaded their next walks ride back down and on from the door.
    ride(g, id, "f2-floor");
    ride(g, id, "f1-floor");
    expect(dist(g.colleague(id).position, door(g, "f1-floor", kind))).toBeLessThan(0.5);
    arrive(g, id, back);
  });

  it("arrives on the player's floor from one that was never loaded", () => {
    const g = new Playtest(s);
    g.skipTo(0, 9 * 60 + 30); // long after 09:03: put straight upstairs
    g.step(2);
    expect(g.colleague("omar-takes-stairs")).toMatchObject({
      floorId: "f2-floor",
      roomId: "f2-hoteling",
    });
    g.skipTo(0, 10 * 60 + 20);
    g.step(2);
    expect(g.models.has("f2-floor")).toBe(false);
    const omar = g.colleague("omar-takes-stairs");
    expect(omar).toMatchObject({ floorId: "f1-floor", moving: true });
    expect(dist(omar.position, door(g, "f1-floor", "stairs"))).toBeLessThan(0.5);
  });

  it("is on the other floor after a clock jump, whether or not it is loaded", () => {
    const g = new Playtest(s);
    expect(g.models.has("f2-floor")).toBe(false);
    g.skipTo(0, 9 * 60 + 30);
    g.step(2);
    for (const id of ["omar-takes-stairs", "nia-takes-elevator"])
      expect(g.colleague(id).floorId).toBe("f2-floor");
  });
});
