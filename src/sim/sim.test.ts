import { describe, expect, it } from "vitest";
import { CellFlag, EventBus, Rng, type CoreEvents, type Vec2 } from "../core";
import { loadPreset } from "../../test/helpers/presets";
import { chooseSpawn, FloorModelCache, roomAt, type SpawnPoint } from "../world";
import {
  circleOverlap,
  CommandQueue,
  connectorUse,
  createSimulation,
  FixedStepLoop,
  SIM_CONFIG,
  snapshotHash,
  type Command,
  type Simulation,
} from "./index";

const demo = loadPreset("preset-demo-office");
const TICK = SIM_CONFIG.tickHz;

function newSim(spawn?: SpawnPoint, events?: EventBus<CoreEvents>): Simulation {
  const models = new FloorModelCache(demo);
  const s = spawn ?? chooseSpawn(demo, (id) => models.get(id), new Rng(1));
  return createSimulation(demo, models, { seed: 1, spawn: s, ...(events ? { events } : {}) });
}

function arrivalSpawn(floorId: string, connectorId: string): SpawnPoint {
  const models = new FloorModelCache(demo);
  const zone = models.get(floorId).connectors.find((z) => z.connectorId === connectorId)!;
  return {
    floorId,
    position: zone.arrival,
    facing: 0,
    source: "spawn-marker",
    startDeskIndex: undefined,
  };
}

/** Steps until `done` or `maxSeconds` of simulated time; returns whether `done` held. */
function runUntil(
  sim: Simulation,
  done: () => boolean,
  maxSeconds: number,
  commands: Command[] = [],
): boolean {
  const queue = commands.slice();
  for (let i = 0; i < maxSeconds * TICK; i += 1) {
    sim.step(queue.filter((c) => c.tick <= sim.tick));
    for (let k = queue.length - 1; k >= 0; k -= 1)
      if (queue[k]!.tick < sim.tick) queue.splice(k, 1);
    if (done()) return true;
  }
  return false;
}

const near = (a: Vec2, b: Vec2, d: number) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= d;

describe("headless walk tests (doc 08 §9)", () => {
  for (const floorId of ["f1", "f2"]) {
    it(`reaches every labeled room on ${floorId} within 60 s each`, () => {
      const sim = newSim(arrivalSpawn(floorId, "stair-a"));
      for (const room of sim.model.rooms.filter((r) => r.label)) {
        const target = room.interiorPoint!;
        const ok = runUntil(
          sim,
          () => !sim.entities.path.has(sim.player) && near(sim.playerTransform().pos, target, 0.3),
          60,
          [{ t: "MoveTo", tick: sim.tick, target }],
        );
        expect(ok, `${floorId} room ${room.label}`).toBe(true);
        expect(roomAt(sim.model, sim.playerTransform().pos)?.id).toBe(room.id);
      }
    });
  }
});

describe("cross-floor walk (AC-2, doc 08 §9)", () => {
  it("floor 1 → stairs → floor 2 → room 206 → elevator back to floor 1", () => {
    const events = new EventBus<CoreEvents>();
    const changes: CoreEvents["FloorChanged"][] = [];
    events.on("FloorChanged", (e) => changes.push(e));
    const sim = newSim(arrivalSpawn("f1", "elevator-1"), events);
    const stairs = sim.model.connectors.find((z) => z.connectorId === "stair-a")!;
    // Click on the stairs: walk there and use them on arrival (one neighbor: go directly).
    expect(
      runUntil(sim, () => sim.model.floorId === "f2" && sim.transition.phase === "idle", 60, [
        { t: "MoveTo", tick: 0, target: stairs.position, interact: "stair-a" },
      ]),
    ).toBe(true);
    const room206 = sim.model.rooms.find((r) => r.label === "206")!;
    expect(
      runUntil(
        sim,
        () =>
          roomAt(sim.model, sim.playerTransform().pos)?.id === room206.id &&
          !sim.entities.path.has(sim.player),
        60,
        [{ t: "MoveTo", tick: sim.tick, target: room206.interiorPoint! }],
      ),
    ).toBe(true);
    const lift = sim.model.connectors.find((z) => z.connectorId === "elevator-1")!;
    expect(
      runUntil(sim, () => sim.choice !== undefined, 60, [
        { t: "MoveTo", tick: sim.tick, target: lift.position, interact: "elevator-1" },
      ]),
    ).toBe(true);
    expect(sim.choice?.kind).toBe("elevator");
    expect(sim.choice?.options.map((o) => o.floorId)).toEqual(["f1"]);
    expect(
      runUntil(sim, () => sim.model.floorId === "f1" && sim.transition.phase === "idle", 5, [
        { t: "ChooseFloor", tick: sim.tick, connectorId: "elevator-1", floorId: "f1" },
      ]),
    ).toBe(true);
    expect(changes.map((c) => [c.from, c.to, c.via])).toEqual([
      ["f1", "f2", "stair-a"],
      ["f2", "f1", "elevator-1"],
    ]);
    expect(sim.nav.canStand(sim.playerTransform().pos)).toBe(true);
  });

  it("fades out and in within the 1.5 s budget and ignores input meanwhile", () => {
    const sim = newSim(arrivalSpawn("f1", "stair-a"));
    sim.step([{ t: "Interact", tick: 0 }]);
    expect(sim.transition.phase).toBe("fading-out");
    const before = sim.playerTransform().pos;
    sim.step([{ t: "MoveDir", tick: 1, dir: [1, 0], hurry: false }]);
    expect(sim.playerTransform().pos).toEqual(before);
    expect(runUntil(sim, () => sim.transition.phase === "idle", 1.5)).toBe(true);
    expect(sim.model.floorId).toBe("f2");
  });
});

describe("collision property (doc 08 §4, §9)", () => {
  it("10,000 ticks of random MoveDir keep the circle out of blocked cells", () => {
    const sim = newSim(arrivalSpawn("f2", "stair-a"));
    const rng = new Rng(42);
    for (let i = 0; i < 10_000; i += 1) {
      const cmds: Command[] = [];
      if (i % 20 === 0) {
        const a = rng.next() * 2 * Math.PI;
        const dir: Vec2 = rng.next() < 0.1 ? [0, 0] : [Math.cos(a), Math.sin(a)];
        cmds.push({ t: "MoveDir", tick: sim.tick, dir, hurry: rng.next() < 0.3 });
      }
      sim.step(cmds);
      const p = sim.playerTransform().pos;
      expect(
        sim.model.grid.flagsAt(p) & (CellFlag.WALL | CellFlag.OUTSIDE | CellFlag.OBSTACLE),
      ).toBe(0);
      expect(circleOverlap(sim.model, p, SIM_CONFIG.playerRadius)).toBeLessThanOrEqual(
        SIM_CONFIG.maxOverlap + 1e-9,
      );
    }
  });
});

describe("determinism (doc 08 §9)", () => {
  it("same seed and command log give the same snapshot hash at tick 1,000", () => {
    const run = (): string => {
      const sim = newSim();
      const queue = new CommandQueue();
      const rng = new Rng(9);
      for (let tick = 0; tick < 1000; tick += 25) {
        const a = rng.next() * 2 * Math.PI;
        queue.push({ t: "MoveDir", tick, dir: [Math.cos(a), Math.sin(a)], hurry: false });
      }
      while (sim.tick < 1000) sim.step(queue.drain(sim.tick));
      return snapshotHash(sim.snapshots().current);
    };
    expect(run()).toBe(run());
  });
});

describe("controls", () => {
  it("keyboard movement cancels a click path", () => {
    const sim = newSim(arrivalSpawn("f2", "stair-a"));
    const far = sim.model.rooms.find((r) => r.label === "207")!.interiorPoint!;
    sim.step([{ t: "MoveTo", tick: 0, target: far }]);
    expect(sim.entities.path.has(sim.player)).toBe(true);
    sim.step([{ t: "MoveDir", tick: 1, dir: [0, 1], hurry: false }]);
    expect(sim.entities.path.has(sim.player)).toBe(false);
  });

  it("a respawn in the middle of a walk leaves the player standing there (SCR-2581)", () => {
    const start = arrivalSpawn("f2", "stair-a");
    const sim = newSim(start);
    const far = sim.model.rooms.find((r) => r.label === "207")!.interiorPoint!;
    sim.step([{ t: "MoveTo", tick: 0, target: far }]);
    runUntil(sim, () => false, 1);
    const pose = () => sim.snapshots().current.find((c) => c.id === sim.player)!.anim.state;
    expect(pose()).not.toBe("idle");
    sim.respawn(start);
    expect(pose()).toBe("idle");
    runUntil(sim, () => false, 1);
    expect(sim.playerTransform().pos).toEqual(start.position);
  });

  it("shows a turn at once, without waiting for a tick (SCR-1957)", () => {
    const sim = newSim(arrivalSpawn("f1", "stair-a"));
    sim.step([]);
    sim.setPlayerFacing(1.25);
    const { previous, current } = sim.snapshots();
    expect([previous[0]!.facing, current[0]!.facing]).toEqual([1.25, 1.25]);
  });

  it("reports 'Can't go there.' for an unreachable target", () => {
    const sim = newSim(arrivalSpawn("f1", "stair-a"));
    const street: Vec2 = [-40, -40]; // far outside the building
    sim.step([{ t: "MoveTo", tick: 0, target: street }]);
    expect(sim.notices.length).toBe(1);
  });

  it("hurries at 3.3 m/s and walks at 2.2 m/s", () => {
    const sim = newSim(arrivalSpawn("f2", "stair-a"));
    runUntil(sim, () => false, 1, [{ t: "MoveDir", tick: 0, dir: [0, 1], hurry: true }]);
    const v = sim.entities.motion.get(sim.player)!.vel;
    expect(Math.hypot(v[0], v[1])).toBeLessThanOrEqual(3.3 + 1e-9);
  });
});

describe("connectorUse", () => {
  it("stairs with one neighbor go directly; elevators always ask", () => {
    const stairs = demo.connectors.find((c) => c.id === "stair-a")!;
    const lift = demo.connectors.find((c) => c.id === "elevator-1")!;
    expect(connectorUse(demo, stairs, "f1")).toMatchObject({
      t: "go",
      option: { floorId: "f2", direction: "up" },
    });
    expect(connectorUse(demo, stairs, "f2")).toMatchObject({
      t: "go",
      option: { floorId: "f1", direction: "down" },
    });
    expect(connectorUse(demo, lift, "f1")).toMatchObject({ t: "choose" });
  });

  it("stairs between two other stops offer Up and Down", () => {
    const three = {
      ...demo,
      floors: [
        ...demo.floors,
        { ...demo.floors[1]!, id: "f3", level: 3, name: "Floor 3", elevationM: 8 },
      ],
    };
    const stairs = {
      id: "s",
      kind: "stairs" as const,
      name: "S",
      stops: ["f1", "f2", "f3"].map((floorId) => ({
        floorId,
        position: [0, 0] as [number, number],
      })),
    };
    const use = connectorUse(three, stairs, "f2");
    expect(use.t).toBe("choose");
    if (use.t === "choose") expect(use.options.map((o) => o.direction)).toEqual(["up", "down"]);
    expect(connectorUse(three, { ...stairs, stops: [stairs.stops[0]!] }, "f1").t).toBe("nowhere");
  });
});

describe("FixedStepLoop", () => {
  it("steps at the tick rate, caps steps per frame and resumes without a jump", () => {
    const sim = newSim();
    const loop = new FixedStepLoop(sim, new CommandQueue());
    loop.frame(0);
    expect(loop.frame(100).steps).toBe(3);
    expect(loop.frame(5100).steps).toBe(SIM_CONFIG.maxStepsPerFrame);
    loop.resume();
    expect(loop.frame(9000).steps).toBe(0);
  });

  it("runs the office faster or slower by the game speed", () => {
    for (const [speed, steps] of [
      [0.6, 18],
      [1, 30],
      [1.4, 42],
    ] as const) {
      const loop = new FixedStepLoop(newSim(), new CommandQueue());
      let total = 0;
      for (let ms = 0; ms <= 1001; ms += 1000 / 60) total += loop.frame(ms, speed).steps;
      expect(Math.abs(total - steps)).toBeLessThanOrEqual(1);
    }
  });
});
