import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { distanceToSegment, type Vec2 } from "../../src/core";
import { compileFloorPlan, validateFloorPlanText } from "../../src/plan";
import { createSimulation, DOOR_CONFIG, type Simulation } from "../../src/sim";
import { FloorModelCache } from "../../src/world";

/** Doors you open and close, elevator doors, labels and walls on the handoff example (SCR-031). */
const plan = validateFloorPlanText(
  readFileSync("docs/floorplan-spec/example-two-floor.json", "utf8"),
).plan!;
const spec = {
  ...compileFloorPlan(plan, { now: "2026-12-19T00:00:00.000Z", appVersion: "test" }),
  worldScale: 1,
};

function sim(at: Vec2, floorId = "f1-floor"): Simulation {
  return createSimulation(spec, new FloorModelCache(spec), {
    seed: 1,
    spawn: { floorId, position: at, facing: 0, source: "spawn-marker", startDeskIndex: undefined },
  });
}

/** Walks with the keyboard toward +y for `seconds`; returns the end position. */
function walkSouth(s: Simulation, seconds: number): Vec2 {
  for (let i = 0; i < seconds * s.config.tickHz; i += 1)
    s.step([{ t: "MoveDir", tick: s.tick, dir: [0, 1], hurry: false }]);
  return s.playerTransform().pos;
}

describe("usable doors", () => {
  it("start closed and block, open on use within reach, and close again", () => {
    // In the corridor north of the copy room door at [14, 8].
    const s = sim([14, 7]);
    expect(walkSouth(s, 2)[1]).toBeLessThan(8);
    expect(s.toggleDoor("f1-copy-room-door")).toBe("opened");
    for (let i = 0; i < 100 && s.playerTransform().pos[1] < 8.7; i += 1) walkSouth(s, 0.05);
    expect(s.playerTransform().pos[1]).toBeGreaterThan(8.6);
    s.step([{ t: "MoveDir", tick: s.tick, dir: [0, 0], hurry: false }]);
    for (let i = 0; i < 30; i += 1) s.step([]); // come to a stop
    expect(s.toggleDoor("f1-copy-room-door")).toBe("closed");
    expect(s.doors.isOpen("f1-floor", "f1-copy-room-door")).toBe(false);
  });

  it("are out of reach from afar and never close on the player", () => {
    const far = sim([3, 6.5]);
    expect(far.toggleDoor("f1-copy-room-door")).toBe("far");
    const s = sim([14, 7.6]);
    s.toggleDoor("f1-copy-room-door");
    walkSouth(s, 0.15);
    const p = s.playerTransform().pos;
    expect(distanceToSegment(p, [13.5, 8], [14.5, 8])).toBeLessThan(0.5);
    expect(s.toggleDoor("f1-copy-room-door")).toBe("blocked");
  });

  it("leave secure doors out: the archive stays shut", () => {
    const model = new FloorModelCache(spec).get("f1-floor");
    expect(model.geometry.doors.some((d) => d.door.id === "f1-archive-door")).toBe(false);
    expect(model.geometry.doors.find((d) => d.door.id === "f1-lift-1-door")?.kind).toBe("elevator");
  });

  it("elevator doors close by themselves and open on arrival", () => {
    const s = sim([10, 3]);
    expect(s.toggleDoor("f1-lift-1-door")).toBe("opened");
    for (let i = 0; i < (DOOR_CONFIG.elevatorOpenS + 1) * s.config.tickHz; i += 1) s.step([]);
    expect(s.doors.isOpen("f1-floor", "f1-lift-1-door")).toBe(false);
    s.arriveOnFloor("f2-floor", "f1-connector-elevator-1");
    expect(s.doors.isOpen("f2-floor", "f2-lift-1-door")).toBe(true);
  });
});

describe("walls and labels", () => {
  const g = new FloorModelCache(spec).get("f1-floor").geometry;

  it("does not extend wall ends at door gaps (no overlap with lintels)", () => {
    const door = g.doors.find((d) => d.door.id === "f1-copy-room-door")!.door;
    const atGap = g.walls.filter(
      (w) =>
        Math.min(
          Math.hypot(w.a[0] - door.center[0], w.a[1] - door.center[1]),
          Math.hypot(w.b[0] - door.center[0], w.b[1] - door.center[1]),
        ) <
        door.width / 2 + 0.01,
    );
    expect(atGap.length).toBeGreaterThan(0);
    for (const w of atGap) {
      const aAtGap = Math.hypot(w.a[0] - door.center[0], w.a[1] - door.center[1]) < door.width;
      expect(aAtGap ? w.extendA : w.extendB).toBe(false);
    }
  });

  it("places every plaque on one wall piece, clear of its ends", () => {
    expect(g.plaques.length).toBeGreaterThan(0);
    for (const p of g.plaques) {
      const at: Vec2 = [p.position[0], p.position[2]];
      const host = g.walls.find((w) => distanceToSegment(at, w.a, w.b) < w.thickness / 2 + 0.05);
      expect(host, p.text).toBeDefined();
      const len = Math.hypot(host!.b[0] - host!.a[0], host!.b[1] - host!.a[1]);
      const t =
        ((at[0] - host!.a[0]) * (host!.b[0] - host!.a[0]) +
          (at[1] - host!.a[1]) * (host!.b[1] - host!.a[1])) /
        len;
      expect(t - 0.25).toBeGreaterThan(0);
      expect(t + 0.25).toBeLessThan(len);
    }
  });
});
