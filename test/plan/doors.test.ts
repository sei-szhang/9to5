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
    s.step([{ t: "MoveDir", tick: s.tick, dir: [0, 1], hurry: true }]);
  return s.playerTransform().pos;
}

function stand(s: Simulation, ticks = 30): void {
  s.step([{ t: "MoveDir", tick: s.tick, dir: [0, 0], hurry: true }]);
  for (let i = 0; i < ticks; i += 1) s.step([]);
}

describe("automatic doors (SCR-034)", () => {
  const door = "f1-copy-room-door";

  it("start closed and block", () => {
    const s = sim([14, 6]);
    expect(s.doors.isOpen("f1-floor", door)).toBe(false);
    expect(walkSouth(s, 0.3)[1]).toBeLessThan(8);
  });

  it("open when the player bumps into them, and let the player through", () => {
    const s = sim([14, 7]);
    walkSouth(s, 0.5);
    expect(s.doors.isOpen("f1-floor", door)).toBe(true);
    walkSouth(s, 1);
    expect(s.playerTransform().pos[1]).toBeGreaterThan(8.6);
  });

  it("close again once the player is far enough away", () => {
    const s = sim([14, 7]);
    walkSouth(s, 0.6);
    expect(s.doors.isOpen("f1-floor", door)).toBe(true);
    // Keep walking south into the copy room, away from the door.
    for (let i = 0; i < 200 && s.doors.isOpen("f1-floor", door); i += 1) walkSouth(s, 0.1);
    const p = s.playerTransform().pos;
    expect(s.doors.isOpen("f1-floor", door)).toBe(false);
    expect(Math.hypot(p[0] - 14, p[1] - 8)).toBeGreaterThan(DOOR_CONFIG.closeDistanceM);
  });

  it("stay open while the player stands in the doorway", () => {
    const s = sim([14, 7]);
    for (let i = 0; i < 120 && s.playerTransform().pos[1] < 7.95; i += 1) walkSouth(s, 0.05);
    stand(s);
    expect(distanceToSegment(s.playerTransform().pos, [13.5, 8], [14.5, 8])).toBeLessThan(0.5);
    expect(s.doors.isOpen("f1-floor", door)).toBe(true);
  });

  it("all close when the day ends (respawn)", () => {
    const s = sim([14, 7]);
    walkSouth(s, 0.6);
    expect(s.doors.openOn("f1-floor").size).toBeGreaterThan(0);
    s.respawn({
      floorId: "f1-floor",
      position: [3, 6.5],
      facing: 0,
      source: "spawn-marker",
      startDeskIndex: undefined,
    });
    expect(s.doors.openOn("f1-floor").size).toBe(0);
  });

  it("leave secure doors out: the archive stays shut", () => {
    const model = new FloorModelCache(spec).get("f1-floor");
    expect(model.geometry.doors.some((d) => d.door.id === "f1-archive-door")).toBe(false);
    expect(model.geometry.doors.find((d) => d.door.id === "f1-lift-1-door")?.kind).toBe("elevator");
  });

  it("elevator doors open on a bump, close by themselves, and open on arrival", () => {
    const s = sim([10, 3]);
    const lift = s.model.geometry.doors.find((d) => d.door.id === "f1-lift-1-door")!;
    s.respawn({
      floorId: "f1-floor",
      position: lift.door.center,
      facing: 0,
      source: "spawn-marker",
      startDeskIndex: undefined,
    });
    s.step([]);
    expect(s.doors.isOpen("f1-floor", "f1-lift-1-door")).toBe(true);
    s.arriveOnFloor("f2-floor", "f1-connector-elevator-1");
    expect(s.doors.isOpen("f2-floor", "f2-lift-1-door")).toBe(true);
    s.doors.tick(DOOR_CONFIG.elevatorOpenS + 1, () => true);
    expect(s.doors.isOpen("f2-floor", "f2-lift-1-door")).toBe(false);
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
