import { describe, expect, it } from "vitest";
import { EventBus, type CoreEvents, type Vec2 } from "../../src/core";
import { accessMarkers } from "../../src/game/access-map";
import { Discovery } from "../../src/game/discovery";
import { newRun } from "../../src/game/layer/run";
import { CommandQueue, createSimulation } from "../../src/sim";
import type { World } from "../../src/workweek";
import { FloorModelCache, beyondDoor, buildFloorModel } from "../../src/world";
import { fixtureWorld, testWorld } from "../helpers/test-world";

const EXIT = "f1-lobby-exit";

/** A player `off` meters inside the way out of `world`, with its run's doors and locks. */
function atExit(world: World, off = 1.5) {
  const run = newRun(world, 7);
  const models = new FloorModelCache(world.office.spec);
  const door = models.get("f1-floor").geometry.doors.find((d) => d.door.id === EXIT)!;
  const { center: c, normal: n, swingSide } = door.door;
  const side = swingSide || 1;
  const inside: Vec2 = [c[0] + n[0] * side * off, c[1] + n[1] * side * off];
  const events = new EventBus<CoreEvents>();
  const seen: string[] = [];
  events.on("ExitReached", ({ id }) => seen.push(`exit ${id}`));
  events.on("AccessRefused", ({ id }) => seen.push(`refused ${id}`));
  const sim = createSimulation(world.office.spec, models, {
    seed: 7,
    spawn: {
      floorId: "f1-floor",
      position: inside,
      facing: 0,
      source: "room",
      startDeskIndex: undefined,
    },
    events,
    access: run.access,
  });
  const queue = new CommandQueue();
  const steps = (n: number): void => {
    for (let i = 0; i < n; i += 1) sim.step(queue.drain(sim.tick));
  };
  const out: Vec2 = [-n[0] * side, -n[1] * side];
  const push = (): void => {
    queue.push({ t: "MoveDir", tick: sim.tick, dir: out, hurry: true });
    steps(60);
  };
  const click = (): void => {
    queue.push({ t: "MoveTo", tick: sim.tick, target: c });
    steps(120);
  };
  return { run, sim, seen, push, click, door, inside };
}

describe("doors out of the building (SCR-2591)", () => {
  it("stays shut and says why until the day can be left early", () => {
    const g = atExit(testWorld("tutorial-going-home"));
    expect(g.run.goHome()?.ready).toBe(false);
    g.push();
    expect(g.seen).toEqual([`refused ${EXIT}`]);
    expect(g.sim.notices[0]).toMatch(/^The way out is locked\. First: /);
    expect(g.sim.doors.isOpen("f1-floor", EXIT)).toBe(false);
  });

  it("asks to leave once the day's work is done, walked or clicked, and never opens", () => {
    for (const use of ["push", "click"] as const) {
      const g = atExit(testWorld("tutorial-going-home"));
      g.run.goHome = () => ({ ready: true, auto: false, waiting: [], missed: [] });
      g[use]();
      expect(g.seen).toEqual([`exit ${EXIT}`]);
      expect(g.sim.doors.isOpen("f1-floor", EXIT)).toBe(false);
    }
  });

  it("is framed and marked red or green like any lock", () => {
    const g = atExit(testWorld("tutorial-going-home"));
    const discovery = new Discovery();
    discovery.encounter([EXIT]);
    const marks = () => accessMarkers(discovery, g.run.access, g.sim.model);
    expect(marks()[0]).toMatchObject({ kind: "locked" });
    g.run.goHome = () => ({ ready: true, auto: false, waiting: [], missed: [] });
    expect(marks()[0]).toMatchObject({ kind: "unlocked", label: "The way out is unlocked." });
  });
});

describe("a locked door's name (SCR-2590)", () => {
  const world = fixtureWorld("locked-doors");

  it("is that of the room on the other side, from either side", () => {
    const model = buildFloorModel(world.office.spec, "f1-floor");
    const run = newRun(world, 7);
    let checked = 0;
    for (const d of model.geometry.doors) {
      if (d.door.exterior || !run.access.isLocked(d.door.id) || d.roomIds.length < 2) continue;
      const { center: c, normal: n } = d.door;
      const names = [1, -1].map((s) => {
        const at: Vec2 = [c[0] + n[0] * s * 0.6, c[1] + n[1] * s * 0.6];
        const far = beyondDoor(model, d, at)!;
        expect(run.access.message(d.door.id, far)).toContain(`${far} is locked`);
        return far;
      });
      expect(names[0]).not.toBe(names[1]);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(0);
  });
});
